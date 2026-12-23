import warning from '@v-c/util/dist/warning'
import { onScopeDispose } from 'vue'

/** The component that shows a DOM node. */
const owners = new WeakMap<Node, object>()

/** `useFreshNode` for Vapor: a DOM node stays where it is shown first, and others get a copy. */
export default function useFreshNode() {
  const owned = new Set<Node>()
  onScopeDispose(() => owned.forEach(node => owners.delete(node)))

  return <T>(node: T): T => {
    if (!(node instanceof Node))
      return node
    if (!owners.has(node)) {
      owners.set(node, owned)
      owned.add(node)
    }
    if (owners.get(node) === owned)
      return node
    warning(false, 'A DOM node of Menu is shown in several places, so it is copied without its listeners. Pass a function that creates it instead.')
    return node.cloneNode(true) as T
  }
}
