import type { VNode } from 'vue'
import type { CustomizeComponent } from '../interface'
import { h } from 'vue'

const nodes = new Map<string, VNode>()

/**
 * The value for `<component :is>`, which takes the name of a tag for the one of a component
 * first: an app may have registered a `Table`. It clones a vnode as it is.
 *
 * Vapor uses `tag.vapor.ts` in its place.
 */
export default function toTag(component: CustomizeComponent): any {
  if (typeof component !== 'string') {
    return component
  }
  let node = nodes.get(component)
  if (!node) {
    nodes.set(component, node = h(component))
  }
  return node
}
