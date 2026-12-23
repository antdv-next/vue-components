import type { Ref } from 'vue'
import type {
  ExpandColumnTitle,
  ExpandIconComponent,
  GetRowKey,
  Key,
  RenderExpandIcon,
  TriggerEventHandler,
} from '../../interface'
import { h, isReactive, unref } from 'vue'
import { renderExpandIcon } from '../../utils/expandUtil'

/** The nodes of the expand column. Vapor uses `expandNodes.vapor.ts` in its place. */

export interface ExpandCellOptions<RecordType> {
  prefixCls: string
  expandedKeys: Ref<Set<Key>> | Set<Key>
  controlledExpandedKeys?: Ref<boolean> | boolean
  getRowKey: Ref<GetRowKey<RecordType>> | GetRowKey<RecordType>
  onTriggerExpand: TriggerEventHandler<RecordType>
  expandIcon?: Ref<RenderExpandIcon<RecordType> | undefined> | RenderExpandIcon<RecordType>
  rowExpandable?: Ref<((record: RecordType) => boolean) | undefined> | ((record: RecordType) => boolean) | undefined
  data?: Ref<readonly RecordType[]> | readonly RecordType[]
  expandRowByClick?: Ref<boolean | undefined> | boolean | undefined
}

export function createExpandAllNode<RecordType>(
  ExpandIcon: ExpandIconComponent<RecordType>,
  getProps: () => Record<string, any>,
): any {
  return h(ExpandIcon as any, getProps())
}

export function renderExpandTitle(columnTitle: ExpandColumnTitle | undefined, expandIcon: any): any {
  return typeof columnTitle === 'function'
    ? (columnTitle as (props: { expandIcon: any }) => any)({ expandIcon })
    : (columnTitle ?? expandIcon)
}

export function renderExpandCell<RecordType>(
  options: ExpandCellOptions<RecordType>,
  expandedKeySet: Set<Key>,
  record: RecordType,
  index: number,
): any {
  const rowKey = unref(options.getRowKey)(record, index)
  const expanded = expandedKeySet.has(rowKey)
  const rowExpandable = unref(options.rowExpandable)
  const expandIcon = unref(options.expandIcon)
  const isPlain = !isReactive(record)
  // `rowExpandable` may read a plain record changed in place before the data was
  // replaced, which the cell can't see. So run again on each replacement.
  if (isPlain && rowExpandable) {
    void unref(options.data)
  }
  // The same goes for a toggled row, also with a custom icon. And when the user changes
  // the keys, anything else that isn't reactive may have changed along with them.
  if (
    unref(options.controlledExpandedKeys)
    || (isPlain && (rowExpandable || expandIcon !== renderExpandIcon))
  ) {
    void unref(options.expandedKeys)
  }
  const recordExpandable = rowExpandable ? rowExpandable(record) : true

  const icon = expandIcon
    ? expandIcon({
        prefixCls: options.prefixCls,
        expanded,
        expandable: recordExpandable,
        record,
        onExpand: options.onTriggerExpand,
      })
    : null

  if (unref(options.expandRowByClick)) {
    return h('span', { onClick: (event: MouseEvent) => event.stopPropagation() }, [icon])
  }
  return icon
}
