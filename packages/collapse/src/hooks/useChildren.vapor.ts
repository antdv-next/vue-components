import type { Slots } from 'vue'
import warning from '@v-c/util/dist/warning'

/** A slot of Vapor renders nodes, and has no elements that could be read. */
export default function useChildren(slots: Slots) {
  return (..._args: unknown[]): any => {
    warning(!slots.default, 'The panels of Collapse cannot be given as child elements in Vapor. Use `items`.')
    return null
  }
}
