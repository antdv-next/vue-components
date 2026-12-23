import type { Ref } from 'vue'

/**
 * Splits `source` into what this component reads itself, and what the slots that it
 * gives away read: `[getValue, getSlotValue]`.
 *
 * In the Virtual DOM such a slot is rendered by the component that gets it. If the slot
 * tracked the value, each change would queue that component a second time, although it is
 * rendered along with this one anyway: conditional slots always make Vue do so. The queue
 * is searched for every updated component, so with many of them that adds up. The slots
 * show what was last rendered instead.
 *
 * Read `getValue` in every render. Vapor uses `useSlotValue.vapor.ts` in its place.
 */
export default function useSlotValue<T>(source: Readonly<Ref<T>>): [getValue: () => T, getSlotValue: () => T] {
  let rendered: T
  return [() => (rendered = source.value), () => rendered]
}
