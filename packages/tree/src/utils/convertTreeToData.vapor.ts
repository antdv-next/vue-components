import type { DataNode } from '../interface'
import warning from '@v-c/util/dist/warning'

/** A slot of Vapor renders nodes, and has no elements that could be read. */
export default function convertTreeToData(rootNodes: any): DataNode[] {
  const hasNodes = Array.isArray(rootNodes) ? rootNodes.length > 0 : !!rootNodes
  warning(!hasNodes, 'The nodes of Tree cannot be read from child elements in Vapor. Use `treeData`.')
  return []
}
