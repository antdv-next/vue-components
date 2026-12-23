import { cloneFreshVNode } from '@v-c/util/dist/vnode'

/**
 * Makes content ready for one more place: the bar and the dropdown show the same labels and
 * icons, and all tabs share one `removeIcon`. Vapor uses `useFreshNode.vapor.ts` in its place.
 */
export default function useFreshNode() {
  return cloneFreshVNode
}
