import type { DataNode } from '../interface'
import TreeNode from '../TreeNode'

/** A slot of Vapor renders nodes, and has no `<TreeNode>` that could be read. `useSlotData` warns about it. */
export function convertChildrenToData(): DataNode[] {
  return []
}

/** Vapor has no vnodes. This has what is read from the ones that `legacyNode.ts` creates. */
export function createLegacyNode(option: DataNode, children: any[]): any {
  return {
    type: TreeNode,
    key: option.key ?? null,
    props: { ...option },
    children: { default: () => children },
  }
}
