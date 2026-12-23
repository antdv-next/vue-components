import type { VNode } from 'vue'
import { createVNode, defineComponent, Fragment, isVNode, Teleport } from 'vue'
import { filterEmpty } from './props-util'

export interface SlotRootProps {
  /**
   * Called with every root of the slot once it is there or replaced, and with
   * `null` once it is gone. `key` only tells several roots apart.
   *
   * The Virtual DOM calls it while rendering, Vapor in `onMounted`. That is after `post`
   * watchers that were triggered before.
   *
   * `root` is an element, or the instance of a Virtual DOM component. Pass it to
   * `getDOM` for an element. Teleported content is no root.
   *
   * `exposed` is what a root component gives to `expose()`, in both modes. Only when a
   * Virtual DOM parent passes the slot to a Vapor component, it is not known.
   */
  onRoot?: (root: any, key: PropertyKey, exposed?: any) => void
}

/** What a root component gives to `expose()`. Without a call, a ref holds its whole instance. */
export function getExposed(root: any) {
  return root && !(root instanceof Node) && root.$?.exposed ? root : undefined
}

/**
 * Unkeyed roots go by their position. The others get a key that cannot be a position:
 * the branches of a `v-if` have the keys 0, 1 and so on.
 */
function getRootKey({ key }: VNode, index: number): PropertyKey {
  return key == null ? index : typeof key === 'symbol' ? key : `key:${key}`
}

/** The roots of a slot, reported to `onRoot`. */
function useRoots(onRoot: NonNullable<SlotRootProps['onRoot']>) {
  const roots = new Map<PropertyKey, any>()

  const setRoot = (key: PropertyKey, root: any) => {
    if (root) {
      // Vue does not clear the previous ref of a root that only got another position
      roots.forEach((other, otherKey) => {
        if (other === root && otherKey !== key)
          setRoot(otherKey, null)
      })
      roots.set(key, root)
    }
    else if (!roots.delete(key)) {
      return
    }
    onRoot(root, key, getExposed(root))
  }

  // One per vnode, not per key: when a root is removed, the next one may have its key already
  const getRef = (key: PropertyKey) => {
    let own: any
    return (root: any) => {
      if (root) {
        own = root
        setRoot(key, root)
      }
      else if (roots.get(key) === own) {
        setRoot(key, null)
      }
    }
  }

  return (slot?: () => any): any[] => {
    const keys = new Set<PropertyKey>()
    return filterEmpty(slot?.()).map((node) => {
      if (!isVNode(node) || node.type === Teleport)
        return node
      let key = getRootKey(node, keys.size)
      // Conditions of different templates have the same keys
      for (let i = 1; keys.has(key); i++)
        key = `key:${String(node.key)}:${i}`
      keys.add(key)
      return createVNode(node as any, { ref: getRef(key) })
    })
  }
}

/**
 * Does the same as `SlotRoot` without a component of its own, which would double
 * the cost of an update. There is none in Vapor, so a template needs both:
 *
 * ```vue
 * <div v-if="renderRoots"><component :is="renderRoots($slots.default)" /></div>
 * <div v-else><SlotRoot :on-root="onRoot"><slot /></SlotRoot></div>
 * ```
 *
 * The `v-if` must not be on the `<component>`: its key would replace the one of the root.
 */
export function useSlotRoots(onRoot: NonNullable<SlotRootProps['onRoot']>): ((slot?: () => any) => VNode) | undefined {
  const getRoots = useRoots(onRoot)
  return (slot) => {
    const nodes = getRoots(slot)
    return nodes.length === 1 && isVNode(nodes[0]) ? nodes[0] : createVNode(Fragment, null, nodes)
  }
}

/**
 * Renders the default slot and reports its roots, which neither a template ref
 * nor a directive can reach. Vapor uses `SlotRoot.vapor.ts` in its place.
 */
const SlotRoot = defineComponent({
  name: 'SlotRoot',
  inheritAttrs: false,
  props: ['onRoot'],
  setup(props: SlotRootProps, { slots }) {
    const getRoots = useRoots((...args) => props.onRoot?.(...args))

    return () => {
      const nodes = getRoots(slots.default)
      // A single root stays the root of the parents too, for their scoped styles
      return nodes.length === 1 ? nodes[0] : nodes
    }
  },
})

export default SlotRoot
