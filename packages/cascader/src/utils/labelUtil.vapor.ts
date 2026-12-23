import isEqual from '@v-c/util/dist/isEqual'
import warning from '@v-c/util/dist/warning'
import { isVNode } from 'vue'

const SPLIT = ' / '

/** Anything but text is created where it is shown, so that it also is removed from there. */
export function joinLabels(labels: any[]): any {
  if (labels.every(label => ['string', 'number'].includes(typeof label)))
    return labels.join(SPLIT)

  return () => labels.flatMap((label, index) => {
    const node = typeof label === 'function' ? label() : copyNode(label)
    return index ? [SPLIT, node] : [node]
  })
}

/** What the item of a tag was made from */
const itemSources = new WeakMap<object, unknown[]>()

/**
 * A label that is not text is a function, which follows what it reads by itself. Its tag
 * would make the content again for another item, so it keeps the item if nothing changed.
 */
export function reuseItems(prevItems?: any[]): (item: any, sources: unknown[]) => any {
  const prevMap = new Map(prevItems?.map(item => [item.key, item]))
  return (item, sources) => {
    if (typeof item.label !== 'function')
      return item
    const prev = prevMap.get(item.key)
    if (typeof prev?.label === 'function' && prev.disabled === item.disabled && isEqual(itemSources.get(prev), sources, true))
      return prev
    itemSources.set(item, sources)
    return item
  }
}

/** The selector has the copy. */
export function getOptionLabel(label: any): any {
  return label
}

/** A node is in one place at a time, and to remove it from another one would throw. */
export function copyNode(node: any): any {
  if (Array.isArray(node))
    return node.map(copyNode)
  // Vue clones a vnode that is mounted already
  if (!node || typeof node !== 'object' || isVNode(node))
    return node

  const isNode = node instanceof Node
  // What `createNode` returns
  const isInstance = !isNode && 'block' in node
  warning(!isNode && !isInstance, 'Cascader shows a label or an icon in several places, but a DOM node or a component instance can be in one place only. Pass a function instead.')
  return isNode ? node.cloneNode(true) : isInstance ? null : node
}
