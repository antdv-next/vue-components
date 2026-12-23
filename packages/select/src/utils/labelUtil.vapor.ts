import warning from '@v-c/util/dist/warning'
import { isVNode } from 'vue'

/** A node is in one place at a time, and to remove it from another one would throw. */
export function cloneLabel(label: any): any {
  if (Array.isArray(label))
    return label.map(cloneLabel)
  // Vue clones a vnode that is mounted already
  if (!label || typeof label !== 'object' || isVNode(label))
    return label

  const isNode = label instanceof Node
  // What `createNode` returns
  const isInstance = !isNode && 'block' in label
  warning(!isNode && !isInstance, 'A label of Select is in the selector and in the list, but a DOM node or a component instance can be in one place only. Pass a function instead.')
  return isNode ? label.cloneNode(true) : isInstance ? null : label
}

/** What `labelRender` returns is in the selector only, so it needs no copy. */
export function wrapLabel(label: any): any {
  return label && typeof label === 'object' && !isVNode(label) ? () => label : label
}
