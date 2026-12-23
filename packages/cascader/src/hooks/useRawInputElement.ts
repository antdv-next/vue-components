import type { Slot } from 'vue'

/**
 * The child of the default slot, which replaces the selector. Vapor uses
 * `useRawInputElement.vapor.ts` in its place.
 */
export default function useRawInputElement(slots: { default?: Slot }): () => (() => any) | undefined {
  // A new function for every render, or BaseSelect would keep the last child
  return () => slots.default ? () => slots.default?.()[0] : undefined
}
