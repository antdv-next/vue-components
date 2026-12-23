import { isVueRenderable } from '@v-c/util'
import { setBlockTracking } from 'vue'

/**
 * Whether there is anything to wrap. Content may be a function or a slot, which has to
 * be called to know. Vapor uses `hasNode.vapor.ts` in its place.
 */
export default function hasNode(node: any): boolean {
  if (typeof node !== 'function')
    return isVueRenderable(node)
  // The template that asks collects the vnodes created meanwhile, but these are not rendered
  setBlockTracking(-1)
  try {
    return isVueRenderable(node())
  }
  finally {
    setBlockTracking(1)
  }
}
