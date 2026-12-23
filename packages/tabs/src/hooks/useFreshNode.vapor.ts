import { cloneFreshVNode } from '@v-c/util/dist/vnode'
import warning from '@v-c/util/dist/warning'
import { getCurrentScope, isVNode, onScopeDispose } from 'vue'

/** The component that shows a DOM node. */
const owners = new WeakMap<Node, object>()

/** `useFreshNode` for Vapor: a DOM node stays where it is shown first, and others get a copy. */
export default function useFreshNode() {
  const scope = getCurrentScope()!

  const freshNode = <T>(node: T): T => {
    if (Array.isArray(node))
      return node.map(freshNode) as T
    if (isVNode(node))
      return cloneFreshVNode(node)
    if (!(node instanceof Node))
      return node
    if (!owners.has(node)) {
      owners.set(node, scope)
      scope.run(() => onScopeDispose(() => owners.delete(node)))
    }
    if (owners.get(node) === scope)
      return node
    warning(false, 'A DOM node of Tabs is shown in several places, so it is copied without its listeners. Pass a function that creates it instead.')
    return node.cloneNode(true) as T
  }
  return freshNode
}
