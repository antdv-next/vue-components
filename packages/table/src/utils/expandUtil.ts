import type {
  ExpandableConfig,
  ExpandIconComponent,
  GetRowKey,
  Key,
  RenderExpandIconProps,
} from '../interface'
import createNode from '@v-c/util/dist/createNode'
import DefaultExpandIcon from './DefaultExpandIcon.vue'

export { DefaultExpandIcon }

export function renderExpandIcon<RecordType>(props: RenderExpandIconProps<RecordType>) {
  return renderRowExpandIcon(DefaultExpandIcon as ExpandIconComponent<RecordType>, props)
}

export function renderRowExpandIcon<RecordType>(
  ExpandIcon: ExpandIconComponent<RecordType>,
  props: RenderExpandIconProps<RecordType>,
) {
  const onClick = (event: MouseEvent) => {
    props.onExpand(props.record, event)
    event.stopPropagation()
  }

  // Read in the function: in Vapor, `props` has getters for what changes
  return createNode(ExpandIcon, () => ({
    type: 'row',
    prefixCls: props.prefixCls,
    record: props.record,
    expanded: props.expanded,
    expandable: !!props.expandable,
    onClick,
  }))
}

export function findAllChildrenKeys<RecordType>(
  data: readonly RecordType[],
  getRowKey: GetRowKey<RecordType>,
  childrenColumnName: string,
): Key[] {
  const keys: Key[] = []

  function dig(list: readonly RecordType[]) {
    (list || []).forEach((item, index) => {
      keys.push(getRowKey(item, index))

      dig((item as any)[childrenColumnName])
    })
  }

  dig(data)

  return keys
}

export function computedExpandedClassName<RecordType>(
  cls: ExpandableConfig<RecordType>['expandedRowClassName'],
  record: RecordType,
  index: number,
  indent: number,
) {
  if (typeof cls === 'string') {
    return cls
  }
  if (typeof cls === 'function') {
    return cls(record, index, indent)
  }
  return ''
}
