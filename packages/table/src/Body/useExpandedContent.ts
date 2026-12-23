import type { TableContextProps } from '../context/TableContext'
import { setBlockTracking } from 'vue'

export interface ExpandedContentInfo {
  record: any
  index: number
  indent: number
  expanded: boolean
}

/**
 * The content of an expanded row, for `useRenderNode`. It is part of the render of the row,
 * which so follows what `expandedRowRender` reads. A new function each time, or the cell would
 * not notice a changed node.
 *
 * Vapor uses `useExpandedContent.vapor.ts` in its place.
 */
export default function useExpandedContent(
  tableContext: TableContextProps,
  getInfo: () => ExpandedContentInfo,
): () => () => any {
  return () => {
    const { expandedRowRender } = tableContext
    const { record, index, indent, expanded } = getInfo()
    // The vnodes would become part of the block that is open, and be patched in there
    setBlockTracking(-1)
    try {
      const content = expandedRowRender(record, index, indent + 1, expanded)
      return () => content
    }
    finally {
      setBlockTracking(1)
    }
  }
}
