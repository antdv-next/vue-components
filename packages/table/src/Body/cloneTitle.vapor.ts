import { cloneVNode, isVNode } from 'vue'

/**
 * `cloneTitle` for Vapor. A DOM node can only be in one place, which is the header. A
 * component as the title has to come in a function, which the measure row calls again.
 */
export default function cloneTitle(title: any): any {
  if (Array.isArray(title)) {
    return title.map(node => cloneTitle(node))
  }
  if (title instanceof Node) {
    return title.cloneNode(true)
  }
  // Given to a table in a Virtual DOM app. The original is mounted in the header, so the copy takes neither its state nor its ref
  if (isVNode(title)) {
    const cloned = cloneVNode(title)
    if (Array.isArray(cloned.children)) {
      cloned.children = cloneTitle(cloned.children)
    }
    return Object.assign(cloned, { el: null, component: null, dynamicChildren: null, ref: null })
  }
  return typeof title === 'object' ? undefined : title
}
