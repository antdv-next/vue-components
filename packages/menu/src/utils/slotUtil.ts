import type { Slot } from 'vue'
import { filterEmpty } from '@v-c/util/dist/props-util'

/** The content of a slot as data, for the payload of an event. Vapor uses `slotUtil.vapor.ts` in its place. */
export function readSlot(slot?: Slot): any {
  return slot?.()
}

export function filterNodes(nodes: any): any {
  return filterEmpty(nodes)
}

/** The slots of a component for a node that it creates outside of its template. */
export function forwardSlots(slots: any): any {
  return slots
}
