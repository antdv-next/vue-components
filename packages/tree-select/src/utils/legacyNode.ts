import type { VNode } from 'vue'
import type { DataNode } from '../interface'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { getNodeChildren, getNodeProps } from '@v-c/util/dist/vnode'
import { createVNode, isVNode, Text, toRaw } from 'vue'
import TreeNode from '../TreeNode'

// What the legacy features need vnodes for. Vapor uses `legacyNode.vapor.ts` in its place.

const BOOLEAN_PROPS = ['disabled', 'checkable', 'selectable', 'disableCheckbox', 'isLeaf']

export function convertChildrenToData(nodes: VNode[] = []): DataNode[] {
  return toRaw(nodes)
    .map((node: VNode) => {
      if (!isVNode(node) || !node.type || node.type === Text) {
        return null
      }

      const {
        key,
      } = node as any

      const { value, ...restProps } = getNodeProps(node, BOOLEAN_PROPS)

      const data: DataNode = {
        key,
        value,
        ...restProps,
      }

      const childData = convertChildrenToData(filterEmpty(getNodeChildren(node) ?? []))
      if (childData.length) {
        data.children = childData
      }

      return data
    })
    .filter((data): data is DataNode => data !== null)
}

/** What `triggerNode` and `allCheckedNodes` of `onChange` have for a node of the tree */
export function createLegacyNode(option: DataNode, children: any[]): any {
  return createVNode(TreeNode as any, option as any, {
    default: () => children,
  })
}
