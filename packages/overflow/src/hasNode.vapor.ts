import { isVueRenderable } from '@v-c/util'

/**
 * `hasNode` for Vapor, where a function creates its elements and components as soon as it
 * is called. So it always counts as content: pass `undefined` for none, not a function.
 */
export default function hasNode(node: any): boolean {
  return isVueRenderable(node)
}
