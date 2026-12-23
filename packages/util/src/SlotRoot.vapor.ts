import type { SlotRootProps } from './SlotRoot'
// @ts-expect-error `createSlot` is only in Vue 3.6
import { createSlot, markRaw, onBeforeUnmount, onMounted, onUpdated, proxyRefs } from 'vue'

export type Block = Node | Block[] | BlockObject | null | undefined

/** A component instance has a `block`, a fragment has `nodes`. None of this is public. */
interface BlockObject {
  block?: Block
  exposed?: any
  isMounted?: boolean
  type?: any
  nodes?: Block
  __vf?: number
  /** Hooks that run once a fragment has other nodes. */
  u?: (() => void)[]
  /** Set by the interop plugin. */
  vnode?: any
}

interface Root {
  el: Element
  exposed?: any
}

/** `TELEPORT` of Vue's `VaporFragment` flags. Nothing public tells a teleport apart. */
export const teleportFlag = 32

const exposedProxies = new WeakMap<object, any>()

/** Unwraps refs like the instance does that a ref holds in the Virtual DOM. */
function unwrapExposed(exposed: any) {
  if (!exposed)
    return
  let proxy = exposedProxies.get(exposed)
  if (!proxy)
    exposedProxies.set(exposed, proxy = proxyRefs(markRaw(exposed)))
  return proxy
}

/**
 * Reports the root elements of a block. A component counts as one, like in the Virtual DOM.
 * `owner` is the instance that renders the block, if not the current one.
 */
export function trackRoots(block: Block, onRoot: (...args: Parameters<NonNullable<SlotRootProps['onRoot']>>) => void, owner?: any) {
  const tracked = new WeakSet<object>()
  let roots: Root[] = []
  let unmounted = false

  const getRoots = (block: Block, res: Root[] = []): Root[] => {
    if (block instanceof Element) {
      res.push({ el: block })
    }
    else if (Array.isArray(block)) {
      block.forEach(item => getRoots(item, res))
    }
    else if (block && !(block instanceof Node)) {
      const isNew = !tracked.has(block)
      tracked.add(block)
      // Both can replace their root by themselves, which does not update this component
      if (!('block' in block)) {
        if (isNew)
          (block.u ||= []).push(update)
      }
      else if (isNew) {
        onUpdated(update, block as any)
        // Has no root until its async setup is done
        if (!block.isMounted)
          onMounted(update, block as any)
      }

      if ('block' in block && block.type?.isContent) {
        // From `useRenderNode`, whose content stands for itself in the Virtual DOM
        getRoots(block.block, res)
      }
      else if ('block' in block) {
        const [root] = getRoots(block.block)
        if (root)
          res.push({ el: root.el, exposed: unwrapExposed(block.exposed) })
      }
      else if (block.vnode?.component) {
        // A Virtual DOM component, from the interop plugin
        const [root] = getRoots(block.nodes)
        if (root)
          res.push({ el: root.el, exposed: unwrapExposed(block.vnode.component.exposed) })
      }
      else if (!(block.__vf! & teleportFlag)) {
        getRoots(block.nodes, res)
      }
    }
    return res
  }

  const setRoots = (next: Root[]) => {
    const prev = roots
    roots = next
    for (let key = 0; key < Math.max(prev.length, next.length); key++) {
      if (prev[key]?.el !== next[key]?.el)
        onRoot(next[key]?.el ?? null, key, next[key]?.exposed)
    }
  }

  function update() {
    if (!unmounted)
      setRoots(getRoots(block))
  }

  onMounted(update)
  onUpdated(update)
  if (owner)
    onUpdated(update, owner)
  onBeforeUnmount(() => {
    unmounted = true
    setRoots([])
  })
}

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
    trackRoots(slot, (...args) => props.onRoot?.(...args))
    return slot
  },
}
