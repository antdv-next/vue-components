import type { ShallowRef, Slot } from 'vue'
import { shallowRef } from 'vue'
import warning from '../warning'

/**
 * `useSlotData` for Vapor, where a slot renders DOM nodes that carry no data. It is
 * always empty: pass the data as a prop.
 */
export function useSlotData<T extends object>(slots: { default?: Slot }): { data: Readonly<ShallowRef<T[]>>, activate: () => void } {
  return {
    data: shallowRef([]),
    activate: () => warning(!slots.default, 'Children cannot be read as data in Vapor. Pass the data as a prop, like `options`, `items` or `treeData`.'),
  }
}
