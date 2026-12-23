import type { ShallowRef, Slot, VNode } from 'vue'
import { computed, getCurrentInstance, isVNode, onBeforeUpdate, setBlockTracking, shallowRef, Text } from 'vue'
import { filterEmpty } from '../props-util'

function isSameValue(prev: any, next: any): boolean {
  if (Object.is(prev, next)) {
    return true
  }
  if (Array.isArray(prev) && Array.isArray(next)) {
    return prev.length === next.length && prev.every((item, index) => isSameValue(item, next[index]))
  }
  // Plain text in a slot is a new vnode every time. Any other vnode may have changed
  // anywhere below it, so it always counts as a change.
  return isVNode(prev) && isVNode(next)
    && prev.type === Text && next.type === Text
    && prev.children === next.children
}

function isSameData(prev: readonly any[], next: readonly any[], childrenKey: string): boolean {
  return prev.length === next.length && prev.every((prevItem, index) => {
    const nextItem = next[index]
    const keys = Object.keys(prevItem)
    return keys.length === Object.keys(nextItem).length && keys.every((key) => {
      if (!(key in nextItem)) {
        return false
      }
      const prevValue = prevItem[key]
      const nextValue = nextItem[key]
      return key === childrenKey && Array.isArray(prevValue) && Array.isArray(nextValue)
        ? isSameData(prevValue, nextValue, childrenKey)
        : isSameValue(prevValue, nextValue)
    })
  })
}

/**
 * Data described by the nodes of the default slot (`<Option>`, `<TreeNode>`...).
 *
 * It is converted again when something the slot reads changes, or when the parent passes
 * another slot function. An equal result keeps its identity, so that a parent which only
 * re-renders does not invalidate everything derived from the data.
 *
 * `data` is empty until the host calls `activate()` at the start of its render: slots must
 * not be called during setup.
 */
export function useSlotData<T extends object>(
  slots: { default?: Slot },
  convert: (nodes: VNode[]) => T[],
  childrenKey = 'children',
): { data: Readonly<ShallowRef<T[]>>, activate: () => void } {
  if (!getCurrentInstance()) {
    throw new Error('`useSlotData` must be called in setup')
  }
  // `slots` is not reactive. This is only written before a render starts, or before its
  // first read, so it never makes the render trigger itself.
  const slot = shallowRef<Slot>()
  let active = false

  const data = computed<T[]>((prev) => {
    // A template reads this with its block open, which collects every component vnode that is
    // created, and one that is never rendered itself would break the next patch.
    setBlockTracking(-1)
    try {
      const next = convert(filterEmpty(slot.value?.() ?? []))
      return prev && isSameData(prev, next, childrenKey) ? prev : next
    }
    finally {
      setBlockTracking(1)
    }
  })

  onBeforeUpdate(() => {
    if (active) {
      slot.value = slots.default
    }
  })

  return {
    data,
    activate: () => {
      if (!active) {
        active = true
        slot.value = slots.default
      }
    },
  }
}
