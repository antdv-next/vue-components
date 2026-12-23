import type { Ref } from 'vue'
import { toRef } from 'vue'

/**
 * The key of an item or a sub menu. The Virtual DOM gets it as a prop: the parent reads the
 * `key` of its vnode. Vapor uses `useEventKey.vapor.ts` in its place.
 */
export default function useEventKey(props: { eventKey?: string }, _name: string): Ref<string | undefined> {
  return toRef(() => props.eventKey)
}
