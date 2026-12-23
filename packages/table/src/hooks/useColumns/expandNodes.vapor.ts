import type { ExpandColumnTitle, ExpandIconComponent, Key } from '../../interface'
import type { ExpandCellOptions } from './expandNodes'
import createNode from '@v-c/util/dist/createNode'
import { isReactive, unref } from 'vue'
import ClickBoundary from '../../utils/ClickBoundary.vue'

/** `expandNodes.ts` for Vapor: functions and getters, so that the icons update instead of being replaced. */

export function createExpandAllNode<RecordType>(
  ExpandIcon: ExpandIconComponent<RecordType>,
  getProps: () => Record<string, any>,
): any {
  return () => createNode(ExpandIcon, getProps)
}

/** A function, as the title is in the header and in the measure row. */
export function renderExpandTitle(columnTitle: ExpandColumnTitle | undefined, createExpandIcon: (() => any) | undefined): any {
  if (typeof columnTitle !== 'function') {
    return columnTitle ?? createExpandIcon
  }
  return () => (columnTitle as (props: { expandIcon: any }) => any)({
    get expandIcon() {
      return createExpandIcon?.()
    },
  })
}

export function renderExpandCell<RecordType>(
  options: ExpandCellOptions<RecordType>,
  expandedKeySet: Set<Key>,
  record: RecordType,
  index: number,
): any {
  const icon = unref(options.expandIcon)?.({
    prefixCls: options.prefixCls,
    get expanded() {
      return expandedKeySet.has(unref(options.getRowKey)(record, index))
    },
    get expandable() {
      const rowExpandable = unref(options.rowExpandable)
      // It may read something that isn't reactive, see `expandNodes.ts`
      if (rowExpandable) {
        const isPlain = !isReactive(record)
        if (isPlain) {
          void unref(options.data)
        }
        if (isPlain || unref(options.controlledExpandedKeys)) {
          void unref(options.expandedKeys)
        }
      }
      return rowExpandable ? rowExpandable(record) : true
    },
    record,
    onExpand: options.onTriggerExpand,
  })

  return unref(options.expandRowByClick)
    ? createNode(ClickBoundary, () => ({ content: icon }))
    : icon
}
