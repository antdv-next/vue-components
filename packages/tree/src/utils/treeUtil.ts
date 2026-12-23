import type { DataNode, Key, NodeElement } from '../interface'
import { toArray } from '@v-c/util/dist/Children/toArray'
import { getNodeProps } from '@v-c/util/dist/vnode'
import warning from '@v-c/util/dist/warning'
import { setBlockTracking } from 'vue'

export * from './dataUtil'

export function isTreeNode(node: NodeElement) {
  return !!(node && node.type && (node.type as any).isTreeNode)
}

const BOOLEAN_PROPS = ['disabled', 'checkable', 'selectable', 'disableCheckbox', 'isLeaf']

export function convertTreeToData(rootNodes: any): DataNode[] {
  function dig(node: any): DataNode[] {
    const treeNodes = toArray(node) as NodeElement[]
    return treeNodes
      .map((treeNode) => {
        if (!isTreeNode(treeNode)) {
          warning(!treeNode, 'Tree/TreeNode can only accept TreeNode as children.')
          return null
        }

        const key = treeNode.key as any as Key
        const props = getNodeProps(treeNode as any, BOOLEAN_PROPS)
        const dataNode: DataNode = {
          key,
          ...props,
        }

        let childrenNodes: any[] = []
        if (treeNode.children) {
          const children = treeNode.children as any
          if (typeof children === 'object' && children.default) {
            childrenNodes = children.default()
          }
          else {
            childrenNodes = children as any
          }
        }

        const parsedChildren = dig(childrenNodes)
        if (parsedChildren.length) {
          ;(dataNode as any).children = parsedChildren
        }

        return dataNode
      })
      .filter((dataNode: DataNode | null): dataNode is DataNode => !!dataNode)
  }

  // Tree calls this in the render of its template, whose open block collects every component vnode
  // that is created. The ones in the slots of the nodes are never mounted.
  setBlockTracking(-1)
  try {
    return dig(rootNodes)
  }
  finally {
    setBlockTracking(1)
  }
}
