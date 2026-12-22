import type { SlotRootProps } from './SlotRoot'
// @ts-expect-error `createSlot` is only in Vue 3.6
import { createSlot, onBeforeUnmount, onMounted, onUpdated } from 'vue'

type Block = Node | Block[] | { block?: Block, nodes?: Block } | null | undefined

/** Only the Virtual DOM can do without the component. */
export function useSlotRoots() {}

/** `SlotRoot` for Vapor, where a slot renders DOM nodes. */
export default {
  __vapor: true,
  name: 'SlotRoot',
  inheritAttrs: false,
  props: ['onRoot'],
  setup(props: SlotRootProps) {
    const slot: Block = createSlot('default')
    const components = new WeakSet<object>()
    let roots: Element[] = []
    let unmounted = false

    /** The root elements of a block. A component counts as one, like in the Virtual DOM. */
    const getRoots = (block: Block, res: Element[] = []): Element[] => {
      if (block instanceof Element) {
        res.push(block)
      }
      else if (Array.isArray(block)) {
        block.forEach(item => getRoots(item, res))
      }
      else if (block && !(block instanceof Node)) {
        if ('block' in block) {
          // It can replace its root by itself, which does not update this component
          if (!components.has(block)) {
            components.add(block)
            onUpdated(update, block as any)
          }
          res.push(...getRoots(block.block).slice(0, 1))
        }
        else {
          getRoots(block.nodes, res)
        }
      }
      return res
    }

    const setRoots = (next: Element[]) => {
      const prev = roots
      roots = next
      for (let key = 0; key < Math.max(prev.length, next.length); key++) {
        if (prev[key] !== next[key])
          props.onRoot?.(next[key] ?? null, key)
      }
    }

    function update() {
      if (!unmounted)
        setRoots(getRoots(slot))
    }

    onMounted(update)
    onUpdated(update)
    onBeforeUnmount(() => {
      unmounted = true
      setRoots([])
    })
    return slot
  },
}
