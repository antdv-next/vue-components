import type { ComputedRef, Slots } from 'vue'
import type { ColumnsType, TableProps } from '../../interface'
import { flattenChildren } from '@v-c/util/dist/props-util'
import { getNodeProps } from '@v-c/util/dist/vnode'
import { computed, effect, isVNode, shallowRef, stop, withCtx } from 'vue'

/** `<Column ellipsis>` in a template passes an empty string. */
const BOOLEAN_PROPS = ['ellipsis', 'fixed', 'hidden', 'resizable']

export function convertChildrenToColumns<RecordType>(children: any): ColumnsType<RecordType> {
  return flattenChildren(children)
    .filter(node => isVNode(node))
    .map((node: any) => {
      const { key, children: nodeChildren } = node
      const { 'data-index': dataIndex, ...props } = getNodeProps(node, BOOLEAN_PROPS)
      const column: any = { key, ...props }
      // Written like a data attribute in templates, which `getNodeProps` leaves alone
      if (dataIndex !== undefined && !('dataIndex' in props))
        column.dataIndex = dataIndex

      if (nodeChildren?.default) {
        // The group is never mounted, so Vue did not bind its slot to the owner. The slot
        // needs that for `resolveComponent` and refs, as it can run outside of a render.
        column.children = convertChildrenToColumns(withCtx(nodeChildren.default, nodeChildren._ctx)())
      }

      return column
    })
    .filter(Boolean)
}

/** Compare columns converted from children: by field, and groups by their leaves. */
function isSameColumns(prev: ColumnsType<any>, next: ColumnsType<any>): boolean {
  return prev.length === next.length && prev.every((prevColumn: any, index) => {
    const nextColumn: any = next[index]
    const keys = Object.keys(prevColumn)
    return keys.length === Object.keys(nextColumn).length && keys.every((key) => {
      const prevValue = prevColumn[key]
      const nextValue = nextColumn[key]
      return Object.is(prevValue, nextValue)
        || (key === 'children'
          && Array.isArray(prevValue)
          && Array.isArray(nextValue)
          && isSameColumns(prevValue, nextValue))
    })
  })
}

/**
 * The columns described by `<Column>` in the default slot, used when there are no `columns`.
 *
 * `update` has to run first in each render of the table: `slots` is not reactive, and must
 * not be called during setup. Vapor uses `useChildrenColumns.vapor.ts` in its place.
 */
export default function useChildrenColumns<RecordType>(
  props: TableProps<RecordType>,
  slots: Slots,
): { childrenColumns: ComputedRef<ColumnsType<RecordType>>, update: (syncTableContext: () => void) => void } {
  // The computed runs the slot again only when the slot itself or something it reads changes,
  // so inline `render` functions stay the same when only the table renders.
  const columnsSlot = shallowRef<typeof slots.default>()

  // Column vnodes and group slots are new on every render of the owner. Keep the previous
  // columns while they are equal: new ones would render every row again.
  const childrenColumns = computed<ColumnsType<RecordType>>((prev) => {
    const next = convertChildrenToColumns<RecordType>(columnsSlot.value?.())
    return prev && isSameColumns(prev, next) ? prev : next
  })

  let currentSlot: typeof slots.default
  const update = (syncTableContext: () => void) => {
    // Compare with a plain variable: reading `columnsSlot` would make the render depend on
    // what it writes, and inline `render` or column groups would then loop forever.
    if (props.columns || currentSlot === slots.default) {
      return
    }
    currentSlot = slots.default
    columnsSlot.value = currentSlot
    // The children of this render need the new columns now. The `watchEffect` of the table runs
    // after it, and never on the server. `effect` keeps these reads out of the render's own.
    stop(effect(syncTableContext))
  }

  return { childrenColumns, update }
}
