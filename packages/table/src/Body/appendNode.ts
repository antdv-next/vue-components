import type useRowInfo from '../hooks/useRowInfo'
import { Fragment, h } from 'vue'

/**
 * The indent and the expand icon of a nested row, in front of the content of a cell. Vapor
 * uses `appendNode.vapor.ts` in its place.
 */
export default function renderAppendNode<RecordType>(
  { tableContext, expanded, hasNestChildren }: ReturnType<typeof useRowInfo<RecordType>>,
  record: RecordType,
  indent: number,
): any {
  const { prefixCls, indentSize, expandIcon, onTriggerExpand } = tableContext
  return h(Fragment, null, [
    h('span', {
      style: { paddingLeft: `${indentSize * indent}px` },
      class: `${prefixCls}-row-indent indent-level-${indent}`,
    }),
    expandIcon({
      prefixCls,
      expanded: expanded.value,
      expandable: hasNestChildren.value,
      record,
      onExpand: onTriggerExpand,
    }),
  ])
}
