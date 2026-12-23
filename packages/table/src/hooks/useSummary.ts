import type { Ref } from 'vue'
import type { TableProps } from '../interface'
import { isVueRenderable } from '@v-c/util/dist/is'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { computed, isVNode, setBlockTracking } from 'vue'

export type SummaryFixed = boolean | 'top' | 'bottom'

export interface SummaryInfo {
  hasSummary: () => boolean
  /** For `useRenderNode`. */
  renderSummary: () => any
  summaryFixed: Readonly<Ref<SummaryFixed>>
}

/**
 * The result of `summary`, and whether that is a `Table.Summary` with `fixed`. Vapor uses
 * `useSummary.vapor.ts` in its place.
 */
export default function useSummary<RecordType>(
  props: TableProps<RecordType>,
  mergedData: Ref<readonly RecordType[]>,
): SummaryInfo {
  const summaryNode = computed(() => {
    // The first one to read this may be a template. Its block would collect the components in
    // the result, although it renders clones of them.
    setBlockTracking(-1)
    try {
      return props.summary?.(mergedData.value)
    }
    finally {
      setBlockTracking(1)
    }
  })

  const summaryFixed = computed<SummaryFixed>(() => {
    const node = Array.isArray(summaryNode.value) ? filterEmpty(summaryNode.value)?.[0] : summaryNode.value
    if (!isVNode(node) || (node.type as any)?.name !== 'TableSummary') {
      return false
    }
    const fixed = node.props?.fixed
    return fixed === '' || fixed
  })

  return {
    hasSummary: () => isVueRenderable(summaryNode.value),
    renderSummary: () => summaryNode.value,
    summaryFixed,
  }
}
