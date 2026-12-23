import type { ShallowRef, Slots } from 'vue'
import { getCurrentInstance, onBeforeUpdate, shallowRef } from 'vue'

/**
 * Changes when the parent passes another slot, for what caches the result of one:
 * `slots` is not reactive. Read it where the slot is called.
 *
 * `slots[name]` alone does not tell. Vue wraps a plain function again on every render
 * of the parent, and a compiled template passes a new function each time, flagged as
 * stable (`_: 1`) if it is the same slot.
 */
export default function useSlotSource(slots: Slots, name = 'default'): Readonly<ShallowRef<unknown>> {
  const instance = getCurrentInstance()!
  const getSource = () => (instance.vnode.children as any)?.[name] ?? slots[name]
  const isStable = () => (instance.vnode.children as any)?._ === 1

  let current = slots[name]
  let stable = isStable()
  const source = shallowRef(getSource())
  onBeforeUpdate(() => {
    if (slots[name] === current)
      return
    const same = stable && isStable() && current && slots[name]
    current = slots[name]
    stable = isStable()
    if (!same)
      source.value = getSource()
  })
  return source
}
