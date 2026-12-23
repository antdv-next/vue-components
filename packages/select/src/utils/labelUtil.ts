import { cloneFreshVNode } from '@v-c/util/dist/vnode'

/**
 * A label is in the selector and in the list, and the virtual list removes and renders it
 * again. Vapor uses `labelUtil.vapor.ts` in its place.
 */
export function cloneLabel(label: any): any {
  return cloneFreshVNode(label)
}

/** What `labelRender` returns is in the selector only. */
export function wrapLabel(label: any): any {
  return label
}
