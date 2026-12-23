import type { VNode } from 'vue'
import type { DataDrivenOptionProps } from './interface'
import { getNodeChildren, getNodeProps } from '@v-c/util/dist/vnode'

/** What `<Option>` elements describe. Vapor uses `legacyUtil.vapor.ts` in its place. */
export function convertChildrenToData(nodes: VNode[]): DataDrivenOptionProps[] {
  return nodes.map((node) => {
    const nodeProps = getNodeProps(node, ['disabled'])
    return { ...nodeProps, label: getNodeChildren(node) ?? nodeProps.label, key: node.key as string }
  })
}
