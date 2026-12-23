import type { RenderedCell } from '../interface'
import { isEmptyNode } from '@v-c/util/dist/is'
import { isVNode } from 'vue'

/** `nodes.ts` for Vapor, where the content may also be a DOM node, or a block of Vue's own classes. */

export function isRenderCell<RecordType>(data: any): data is RenderedCell<RecordType> {
  return !!data && Object.getPrototypeOf(data) === Object.prototype && !isVNode(data)
}

export function filterNodes(nodes: any[]): any[] {
  return nodes.flat().filter(node => !isEmptyNode(node))
}

export function getNodeText(node: any): string | undefined {
  if (typeof node === 'string' || typeof node === 'number') {
    return node.toString()
  }
  if (isVNode(node)) {
    return typeof node.children === 'string' ? node.children : undefined
  }
  const text = node instanceof Element && node.childNodes.length === 1 ? node.firstChild : node
  return text instanceof Text ? text.data : undefined
}
