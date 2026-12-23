// @ts-expect-error `createSlot` is only in Vue 3.6
import { createSlot } from 'vue'

/** Calling a slot creates its elements and effects, which nothing would remove again. */
export function readSlot(): any {}

export function filterNodes(nodes: any): any {
  return nodes
}

/**
 * What a template compiles `<slot />` in a component to. The slots themselves do not work in
 * another component if a Virtual DOM parent has passed them.
 */
export function forwardSlots(slots: any): any {
  return slots.default && { default: () => createSlot('default') }
}
