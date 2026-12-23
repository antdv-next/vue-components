import type { Ref } from 'vue'
import { h } from 'vue'

/**
 * Creates the list for `popupRender`, as a vnode that can be cloned. Vapor uses
 * `useOptionList.vapor.ts` in its place.
 */
export default function useOptionList(getOptionList: () => any, listRef: Ref<any>): () => any {
  return () => h(getOptionList(), { ref: listRef })
}
