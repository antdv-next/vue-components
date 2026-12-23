import type { ComputedRef, Slots } from 'vue'
import type { PerfRecord } from '../context/PerfContext'
import type { TableContextProps } from '../context/TableContext'
import type { CellContent } from './content'
import type { CellProps } from './interface'
import { computed, shallowRef, watch } from 'vue'
import { getRenderCell, renderContent, renderCustomContent } from './content'

/**
 * The expensive part of a cell is the user `render` / `bodyCell` (`headerCell`)
 * call. Without memoization every unrelated ancestor re-render (e.g. toggling
 * table `loading`) re-runs them for every cell. We cache the produced child
 * node and only recompute when the inputs that actually feed the render change.
 * This mirrors rc-table's `useCellRender` + `React.memo(Cell)` behavior.
 *
 * Vapor uses `useCellContent.vapor.ts` in its place.
 */
export default function useCellContent(
  props: CellProps<any>,
  slots: Slots,
  tableContext: TableContextProps,
  perfRecord: PerfRecord,
): () => CellContent {
  let readContent: () => CellContent

  if (typeof props.shouldCellUpdate === 'function') {
    // Explicit opt-out: recompute only when `shouldCellUpdate(next, prev)` allows
    // it (compared by record), gating every other input as well. Computed lazily
    // during render so slot invocations stay inside the render phase.
    let dirty = true
    let cached: CellContent
    const tick = shallowRef(0)
    watch(
      [
        () => props.record,
        () => props.dataIndex,
        () => props.index,
        () => props.renderIndex,
        () => props.render,
        () => props.rowType,
        () => props.children,
        () => tableContext.flattenColumns,
        () => tableContext.bodyCell,
        () => tableContext.headerCell,
      ],
      (next, prev) => {
        const nextRecord = next[0]
        const prevRecord = prev[0]
        if (props.shouldCellUpdate && !props.shouldCellUpdate(nextRecord, prevRecord)) {
          return
        }
        dirty = true
        tick.value += 1
      },
    )
    readContent = () => {
      // Subscribe the render effect to recompute decisions.
      void tick.value
      if (dirty || !cached) {
        const content = renderContent(props, slots, perfRecord)
        cached = {
          ...content,
          rawChildNode: renderCustomContent(props, tableContext, () => content.rawChildNode) ?? content.rawChildNode,
        }
        dirty = false
      }
      return cached
    }
  }
  else {
    // Default path: a computed auto-tracks the reactive state actually read while
    // rendering (record fields, slot deps, ...), so it never goes stale yet skips
    // recomputation when nothing relevant changed.
    let contentFresh = false
    const createContentMemo = () => computed<CellContent>((prev) => {
      contentFresh = true
      const next = renderContent(props, slots, perfRecord)
      // A new `render` with the same result is no change for `bodyCell`
      return prev
        && Object.is(prev.rawChildNode, next.rawChildNode)
        && !prev.legacyCellProps
        && !next.legacyCellProps
        ? prev
        : next
    })
    let contentMemo = createContentMemo()
    // A record that isn't reactive may have been changed in place, which the memo can't
    // see. So whenever `bodyCell` runs again, the content it goes with is read again too,
    // unless that has just happened.
    const refreshContent = () => {
      if (!contentFresh) {
        contentMemo = createContentMemo()
      }
    }
    let hasCellProps = false
    let customMemo: ComputedRef<{ node: any }> | undefined
    // Vue may run this before the render, to find out whether one is needed. The new object
    // makes sure that it is: the content may differ even if `bodyCell` returns the same.
    const createCustomMemo = () => computed(() => {
      let running = true
      const node = renderCustomContent(props, tableContext, () => {
        if (running) {
          refreshContent()
        }
        return contentMemo.value.rawChildNode
      })
      running = false
      if (node === undefined || hasCellProps) {
        refreshContent()
      }
      return { node }
    })
    readContent = () => {
      let content = contentMemo.value
      // Most cells have no `bodyCell`, so don't create the second computed for them
      if (getRenderCell(props, tableContext)) {
        customMemo ??= createCustomMemo()
        const { node } = customMemo.value
        content = contentMemo.value
        hasCellProps = !!content.legacyCellProps
        content = { ...content, rawChildNode: node ?? content.rawChildNode }
      }
      contentFresh = false
      return content
    }
  }

  return readContent
}
