import type { ComputedRef, EffectScope, Slots } from 'vue'
import type { PerfRecord } from '../context/PerfContext'
import type { TableContextProps } from '../context/TableContext'
import type { CellContent } from './content'
import type { CellProps } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { isVueRenderable } from '@v-c/util/dist/is'
// @ts-expect-error `renderEffect` is only in Vue 3.6
import { computed, effectScope, onScopeDispose, renderEffect, shallowRef } from 'vue'
import peek from '../utils/peek'
import { getRenderCell, renderContent, renderCustomContent } from './content'
import { isRenderCell } from './nodes'

function isText(value: unknown): value is string | number {
  return typeof value === 'string' || typeof value === 'number'
}

/**
 * Another index would create the content anew when rows are sorted or removed, with any
 * state in it. So it is only followed if `render` may take it.
 */
function readRenderIndex(props: CellProps<any>): number {
  const read = () => props.renderIndex ?? props.index ?? 0
  const length = props.render?.length
  return length === 1 || length === 2 ? peek(read) : read()
}

/** Owns the components that a user function creates, or they would never unmount. */
function useRenderScope() {
  let scope: EffectScope | undefined
  onScopeDispose(() => scope?.stop())
  return <T>(render: () => T): T => {
    const prev = scope
    scope = effectScope(true)
    const result = scope.run(render)!
    prev?.stop()
    return result
  }
}

/**
 * `useCellContent` for Vapor. An effect of its own runs the user `render` / `bodyCell`, as the
 * result decides more than what is in the cell: its spans, class and title. It runs again
 * when something changes that it has read, which only a reactive or another record tells.
 */
export default function useCellContent(
  props: CellProps<any>,
  slots: Slots,
  tableContext: TableContextProps,
  perfRecord: PerfRecord,
): () => CellContent {
  const renderNode = useRenderNode()
  const content = shallowRef<CellContent>()
  // What `content` holds, for the effects that write it
  let current: CellContent | undefined

  const runContent = useRenderScope()
  const runCustom = useRenderScope()
  const readContent = () => {
    const render = () => renderContent(props, slots, perfRecord, readRenderIndex)
    // Nothing but a value of the record creates no components
    return props.render || props.children !== undefined || slots.default ? runContent(render) : render()
  }

  // Only for cells with a `bodyCell` / `headerCell`. It reads `text` lazily, so that it is not
  // called again for another `render` that it takes nothing from. See `useCellContent.ts`.
  let contentFresh = false
  let contentMemo: ComputedRef<CellContent> | undefined
  let customMemo: ComputedRef<{ node: any }> | undefined
  const createContentMemo = () => computed<CellContent>((prev) => {
    contentFresh = true
    const next = readContent()
    return prev
      && Object.is(prev.rawChildNode, next.rawChildNode)
      && !prev.legacyCellProps
      && !next.legacyCellProps
      ? prev
      : next
  })
  // Also needed for a node that is shown again: the former content takes it along
  const refreshContent = () => {
    if (!contentFresh || !contentMemo) {
      contentMemo = createContentMemo()
    }
  }
  const createCustomMemo = () => computed(() => {
    let running = true
    const node = runCustom(() => renderCustomContent(props, tableContext, () => {
      if (running) {
        refreshContent()
      }
      return contentMemo!.value.rawChildNode
    }, true))
    running = false
    if (node === undefined || current?.legacyCellProps) {
      refreshContent()
    }
    return { node }
  })

  let lastCustom: { node: any } | undefined

  const update = () => {
    let next: CellContent
    let custom: { node: any } | undefined
    if (getRenderCell(props, tableContext)) {
      contentMemo ??= createContentMemo()
      customMemo ??= createCustomMemo()
      custom = customMemo.value
      next = contentMemo.value
      if (custom.node !== undefined) {
        next = { ...next, rawChildNode: custom.node }
      }
      contentFresh = false
    }
    else {
      contentMemo = customMemo = undefined
      next = readContent()
    }

    const prev = current
    const { rawChildNode } = next
    // An equal text keeps its node, and with it a selection of the user
    const isSame = !!prev
      && !next.legacyCellProps
      && !prev.legacyCellProps
      && rawChildNode === prev.rawChildNode
      && (isText(rawChildNode) || (custom?.node !== undefined && custom === lastCustom))
    lastCustom = custom
    if (!isSame) {
      current = {
        ...next,
        // Like in the Virtual DOM, an object that is no node shows nothing
        node: isVueRenderable(rawChildNode) && !isRenderCell(rawChildNode)
          ? renderNode(rawChildNode)
          : null,
      }
      content.value = current
    }
  }

  if (typeof props.shouldCellUpdate === 'function') {
    // Explicit opt-out, see `useCellContent.ts`
    let prevRecord: any
    renderEffect(() => {
      void [
        props.dataIndex,
        props.index,
        props.renderIndex,
        props.render,
        props.rowType,
        props.children,
        tableContext.flattenColumns,
        tableContext.bodyCell,
        tableContext.headerCell,
      ]
      const { record, shouldCellUpdate } = props
      const skipped = !!current && shouldCellUpdate && !shouldCellUpdate(record!, prevRecord)
      prevRecord = record
      if (!skipped) {
        contentMemo = customMemo = undefined
        // Stopped at once, so that nothing the content reads can bypass `shouldCellUpdate`
        const once = effectScope()
        once.run(() => renderEffect(update))
        once.stop()
      }
    })
  }
  else {
    renderEffect(update)
  }

  return () => content.value!
}
