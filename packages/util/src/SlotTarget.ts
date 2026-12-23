import type { VNode } from 'vue'
import type { SlotRootProps } from './SlotRoot'
import { createVNode, defineComponent, isVNode, mergeProps, Teleport, Text } from 'vue'
import { filterEmpty } from './props-util'
import { getExposed } from './SlotRoot'

export interface SlotTargetProps {
  /**
   * Props, attributes and listeners for the child. `class`, `style` and listeners
   * are merged with its own, anything else replaces them.
   *
   * Pass a `computed`: it is applied again whenever its identity changes.
   */
  bind?: Record<string, any>
  /** Called with the child, see `SlotRoot`. */
  onRoot?: SlotRootProps['onRoot']
}

/**
 * Does the same as `SlotTarget` without a component of its own. There is none in
 * Vapor, so a template needs both, see `useSlotRoots`. Merge the `attrs` of your
 * component into `bind`, or targets cannot be nested.
 *
 * It returns a list if there is no child, so render it with `useRenderNode`, and as the
 * only root of a template: next to others, Vue may move an element that it had replaced.
 */
export function useSlotTarget(onRoot: NonNullable<SlotTargetProps['onRoot']>): ((slot: (() => any) | undefined, bind?: SlotTargetProps['bind']) => VNode | VNode[]) | undefined {
  // Stable: Vue calls a function ref again whenever it is a new one.
  const ref = (root: any) => onRoot(root, 0, getExposed(root))
  return (slot, bind) => {
    const nodes: VNode[] = filterEmpty(slot?.())
    const child = nodes.find(node => isVNode(node) && node.type !== Text && node.type !== Teleport)
    return child ? createVNode(child, { ...bind, ref }) : nodes
  }
}

/**
 * Renders the child of the default slot with more props, attributes and listeners.
 * It must be a single element or component. With several, the Virtual DOM renders
 * the first one only, and Vapor renders all of them as they are.
 *
 * Attributes for `SlotTarget` itself are for the child too, so targets can be nested.
 * They come from further outside and win over `bind`.
 *
 * Vapor uses `SlotTarget.vapor.ts` in its place.
 *
 * ```vue
 * <SlotTarget :bind="childProps" :on-root="setTarget"><slot /></SlotTarget>
 * ```
 */
const SlotTarget = defineComponent({
  name: 'SlotTarget',
  inheritAttrs: false,
  props: ['bind', 'onRoot'],
  setup(props: SlotTargetProps, { slots, attrs }) {
    const renderTarget = useSlotTarget((...args) => props.onRoot?.(...args))!
    return () => {
      const { bind } = props
      const outer = Object.keys(attrs).length ? attrs : undefined
      return renderTarget(slots.default, bind && outer ? mergeProps(bind, outer) : bind ?? outer)
    }
  },
})

export default SlotTarget
