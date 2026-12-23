import type { VueNode } from '@v-c/util/dist/type'
import { cloneFreshVNode } from '@v-c/util/dist/vnode'
import { cloneVNode, isVNode } from 'vue'

const SPLIT = ' / '

/**
 * What the selector shows for the labels of a path. Vapor uses `labelUtil.vapor.ts` in
 * place of this file.
 */
export function joinLabels(labels: any[]): VueNode {
  if (labels.every(label => ['string', 'number'].includes(typeof label))) {
    return labels.join(SPLIT)
  }

  const join = () => labels.reduce((list: any[], label, index) => {
    const node = typeof label === 'function' ? label() : label
    const nextLabel = isVNode(node) ? cloneVNode(node, { key: index }) : node
    if (index === 0) {
      return [nextLabel]
    }
    return [...list, SPLIT, nextLabel]
  }, [])

  // Functions of the user are only safe to call while their result is rendered
  return labels.some(label => typeof label === 'function') ? join : join()
}

/** Every tag gets a new item: a custom render may read state that is not reactive. */
export function reuseItems(_prevItems?: any[]): (item: any, sources: unknown[]) => any {
  return item => item
}

/** For the label of an option in its column. The selector may show it at the same time. */
export function getOptionLabel(label: any): any {
  return cloneFreshVNode(label)
}

/** For a node that is shown on many options. */
export function copyNode(node: any): any {
  return node
}
