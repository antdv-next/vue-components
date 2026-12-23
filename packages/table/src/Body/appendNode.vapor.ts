import type { ShallowRef } from 'vue'
import type useRowInfo from '../hooks/useRowInfo'
import { shallowRef, triggerRef } from 'vue'

interface RowState {
  record: ShallowRef<any>
  indent: ShallowRef<number>
  /** For a record that was given children in place, before the data was replaced. */
  version: ShallowRef<undefined>
  render: () => any
}

const states = new WeakMap<object, RowState>()

/**
 * `renderAppendNode` for Vapor. It returns a function, which the cell calls: what the icon
 * reads does not concern the other cells, and it stays when they get new props.
 */
export default function renderAppendNode<RecordType>(
  rowInfo: ReturnType<typeof useRowInfo<RecordType>>,
  record: RecordType,
  indent: number,
): any {
  let state = states.get(rowInfo)
  if (!state) {
    state = {
      record: shallowRef(record),
      indent: shallowRef(indent),
      version: shallowRef(),
      render: () => renderIcon(rowInfo, state!),
    }
    states.set(rowInfo, state)
  }
  state.record.value = record
  state.indent.value = indent
  triggerRef(state.version)
  return state.render
}

function renderIcon({ tableContext, expanded, hasNestChildren }: ReturnType<typeof useRowInfo<any>>, { record, indent, version }: RowState) {
  const { prefixCls, indentSize, expandIcon, onTriggerExpand } = tableContext
  const span = document.createElement('span')
  span.style.paddingLeft = `${indentSize * indent.value}px`
  span.className = `${prefixCls}-row-indent indent-level-${indent.value}`
  return [span, expandIcon({
    prefixCls,
    // Getters, so that an icon component gets new props instead of being replaced
    get expanded() {
      return expanded.value
    },
    get expandable() {
      void version.value
      return hasNestChildren.value
    },
    get record() {
      return record.value
    },
    onExpand: onTriggerExpand,
  })]
}
