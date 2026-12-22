import { createTextVNode, Fragment, getCurrentInstance, h, isVNode } from 'vue'

const isEmpty = (node: unknown) => node == null || typeof node === 'boolean'

/**
 * Turns content passed as a prop (text, vnodes, arrays, or a function returning
 * any of them) into a value for `<component :is>`, in the Virtual DOM and in Vapor:
 *
 *     <component :is="renderNode(icon)" />
 *
 * Call it in `setup`.
 */
export default function useRenderNode() {
  // A Vapor component has no public instance. It renders DOM nodes, and vnodes
  // only where the interop plugin is installed, i.e. when it is given some.
  const isVdom = !!getCurrentInstance()

  const toText = (node: unknown) => {
    const text = isEmpty(node) ? '' : String(node)
    return isVdom ? createTextVNode(text) : document.createTextNode(text)
  }

  return (node: any): any => {
    const value = typeof node === 'function' ? node() : node
    if (isEmpty(value))
      return null
    if (typeof value !== 'object')
      return toText(value)
    if (!Array.isArray(value))
      return value
    if (isVdom || value.some(isVNode))
      return h(Fragment, null, value)
    return value.map(item => item && typeof item === 'object' ? item : toText(item))
  }
}
