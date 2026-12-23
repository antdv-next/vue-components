import type { RenderedCell } from '../interface'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { isVNode } from 'vue'

/** What a cell needs to know about its content. Vapor uses `nodes.vapor.ts` in its place. */

export function isRenderCell<RecordType>(data: any): data is RenderedCell<RecordType> {
  return data && typeof data === 'object' && !Array.isArray(data) && !isVNode(data)
}

export function filterNodes(nodes: any[]): any[] {
  return filterEmpty(nodes)
}

export function getNodeText(node: any): string | undefined {
  if (typeof node === 'string' || typeof node === 'number') {
    return node.toString()
  }
  return isVNode(node) && typeof node.children === 'string' ? node.children : undefined
}
