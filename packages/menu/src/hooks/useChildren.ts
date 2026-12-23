import type { Ref, Slots } from 'vue'
import useSlotSource from '@v-c/util/dist/hooks/useSlotSource'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { computed } from 'vue'
import { parseChildren } from '../utils/commonUtil'

/**
 * The child elements in the default slot, with their `key` as a prop. Only the Virtual DOM can
 * read it: there is no function in Vapor, which renders the slot as it is.
 *
 * They stay the same until the slot or what it reads changes, so that a sub menu which opens
 * leaves its items alone.
 */
export default function useChildren(slots: Slots, keyPath: Ref<(string | undefined)[]>, skipEmpty = false): (() => any[]) | undefined {
  const source = useSlotSource(slots)
  const nodes = computed(() => {
    void source.value
    const children = slots.default?.()
    return parseChildren(skipEmpty ? filterEmpty(children) : children, keyPath.value)
  })
  return () => nodes.value
}
