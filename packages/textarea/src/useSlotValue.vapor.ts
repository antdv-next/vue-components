import type { Ref } from 'vue'

/** There is no render to follow in Vapor: a slot shows what it tracks. */
export default function useSlotValue<T>(source: Readonly<Ref<T>>): [getValue: () => T, getSlotValue: () => T] {
  const getValue = () => source.value
  return [getValue, getValue]
}
