import { cloneFreshVNode } from '@v-c/util/dist/vnode'

/**
 * Makes a node that is shown in several places ready for one more: one icon is shared by all
 * items, and the overflow popup renders the items of the menu a second time. Vapor uses
 * `useFreshNode.vapor.ts` in its place.
 */
export default function useFreshNode() {
  return cloneFreshVNode
}
