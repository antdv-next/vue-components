import type { VNode } from 'vue'
import { createVNode, defineComponent, Fragment, isVNode } from 'vue'
import { filterEmpty } from './props-util'

export interface SlotRootProps {
  /**
   * Called with every root of the slot once it is there or replaced, and with
   * `null` once it is gone. Several roots are told apart by `key`.
   *
   * `root` is what a template ref would hold: an element, or the instance of a
   * Virtual DOM component. Pass it to `getDOM` for an element.
   */
  onRoot?: (root: any, key: PropertyKey) => void
}

/** The roots of a slot, reported to `onRoot`. */
function useRoots(onRoot: NonNullable<SlotRootProps['onRoot']>) {
  // Stable per root: Vue calls a function ref again whenever it is a new one.
  const refs = new Map<PropertyKey, (root: any) => void>()

  const getRef = (key: PropertyKey) => {
    let ref = refs.get(key)
    if (!ref) {
      ref = (root) => {
        if (!root)
          refs.delete(key)
        onRoot(root, key)
      }
      refs.set(key, ref)
    }
    return ref
  }

  return (slot?: () => any): any[] => filterEmpty(slot?.()).map((node, index) =>
    isVNode(node) ? createVNode(node as any, { ref: getRef(node.key ?? index) }) : node)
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
    const getRoots = useRoots((root, key) => props.onRoot?.(root, key))

    return () => {
      const nodes = getRoots(slots.default)
      // A single root stays the root of the parents too, for their scoped styles
      return nodes.length === 1 ? nodes[0] : nodes
    }
  },
})

export default SlotRoot
