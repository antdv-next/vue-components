import { filterEmpty } from '@v-c/util/dist/props-util'
import { cloneVNode, isVNode } from 'vue'

/**
 * Deep-clone the title vnode tree so the measure-row copy doesn't share refs
 * with the real header (fixes the sorter-page bug from da584d2).
 *
 * Vapor uses `cloneTitle.vapor.ts` in its place.
 */
export default function cloneTitle(title: any): any {
  if (Array.isArray(title)) {
    return title.map(node => cloneTitle(node))
  }
  if (isVNode(title)) {
    const cloned: any = cloneVNode(title, { ref: undefined })
    if (cloned.component) {
      // In a hydrated app a component vnode with an `el` adopts that node of the header
      cloned.el = null
      cloned.component = null
    }
    let children = cloned.children
    if (cloned.children?.default && typeof cloned.children.default === 'function') {
      children = filterEmpty(cloned.children?.default?.())
      if (Array.isArray(children)) {
        children = children.map((child: any) => cloneTitle(child))
      }
      else if (isVNode(children)) {
        children = cloneTitle(children)
      }
      cloned.children.default = () => children
    }
    else if (Array.isArray(children)) {
      cloned.children = children.map((child: any) => cloneTitle(child))
    }

    return cloned
  }
  return title
}
