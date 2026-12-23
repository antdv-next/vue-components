import { Fragment, h, Text } from 'vue'
import { isEmptyNode } from '../is'

/**
 * Turns content passed as a prop (text, vnodes, arrays, or a function returning
 * any of them) into a value for `<component :is>`, in the Virtual DOM and in Vapor:
 *
 *     <component :is="renderNode(icon)" />
 *     <component :is="renderNode(itemRender, item, index)" />
 *
 * Call it in `setup`. Vapor uses `useRenderNode.vapor.ts` in its place.
 */
export default function useRenderNode() {
  return (node: any, ...args: any[]): any => {
    const value = typeof node === 'function' ? node(...args) : node
    if (isEmptyNode(value))
      return null
    if (typeof value === 'object' && !Array.isArray(value) && value.type !== Text)
      return value
    // Not a plain text vnode, not even a given one: Vue points its element at the one of the content before
    // it. That one is gone if it was a component, and the next change would throw.
    // A list is copied because Vue replaces the children in place.
    return h(Fragment, null, Array.isArray(value) ? [...value] : [typeof value === 'object' ? value : String(value)])
  }
}
