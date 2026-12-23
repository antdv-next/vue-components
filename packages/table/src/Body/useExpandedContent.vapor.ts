import type { TableContextProps } from '../context/TableContext'
import type { ExpandedContentInfo } from './useExpandedContent'
import peek from '../utils/peek'

/** `useExpandedContent` for Vapor, where another function would replace the content. */
export default function useExpandedContent(
  tableContext: TableContextProps,
  getInfo: () => ExpandedContentInfo,
): () => () => any {
  const renderContent = () => {
    const { expandedRowRender } = tableContext
    // `getInfo` has getters. Most functions don't take `expanded`, and following it would
    // replace the content, with the state in it, whenever the row is toggled. So would the
    // index when the rows are sorted.
    const info = getInfo()
    const index = expandedRowRender.length === 1 ? peek(() => info.index) : info.index
    const expanded = expandedRowRender.length > 3 ? info.expanded : peek(() => info.expanded)
    return expandedRowRender(info.record, index, info.indent + 1, expanded)
  }
  return () => renderContent
}
