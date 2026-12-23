import type { Ref } from 'vue'
import type { TableProps } from '../interface'
import type { SummaryFixed, SummaryInfo } from './useSummary'
import { isEmptyNode, isVueRenderable } from '@v-c/util/dist/is'
// @ts-expect-error `renderEffect` is only in Vue 3.6
import { effectScope, isVNode, renderEffect, shallowRef } from 'vue'

/**
 * Asks for it like the component itself would. Its own `props` no longer change once the scope
 * is stopped, so `fixed` alone could not move the summary.
 */
function readFixed(node: any): SummaryFixed | '' | undefined {
  if (isVNode(node))
    return node.props?.fixed
  const { $: sources = [], ...own } = node.rawProps ?? {}
  return [own, ...sources].reduce((fixed: any, source: any) => {
    const values = typeof source === 'function' ? source() : source
    if (!values || !('fixed' in values))
      return fixed
    // `summary` may be compiled: then every value is a function of its own
    return typeof values.fixed === 'function' ? values.fixed() : values.fixed
  }, undefined)
}

/**
 * `useSummary` for Vapor. Where the summary goes depends on what `summary` returns, but the
 * cells in there have to be created in that place. So it runs once more to find out.
 */
export default function useSummary<RecordType>(
  props: TableProps<RecordType>,
  mergedData: Ref<readonly RecordType[]>,
): SummaryInfo {
  const summaryFixed = shallowRef<SummaryFixed>(false)
  const rendered = shallowRef(false)

  const renderSummary = () => props.summary?.(mergedData.value)

  renderEffect(() => {
    const scope = effectScope(true)
    const result = scope.run(renderSummary)
    const node = Array.isArray(result) ? result.find(item => !isEmptyNode(item)) : result
    const fixed = node?.type?.name === 'TableSummary' && readFixed(node)
    rendered.value = isVueRenderable(result)
    summaryFixed.value = fixed === '' || fixed || false
    scope.stop()
  })

  return { hasSummary: () => rendered.value, renderSummary, summaryFixed }
}
