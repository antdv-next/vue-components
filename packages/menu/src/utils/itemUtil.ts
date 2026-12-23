import type { ItemType } from '../interface'

export interface ItemNodeData {
  key: string
  /** The item itself, so that what does not change stays the same. */
  props: any
}

/** The items to render, with the key of each. */
export function getItemNodes(items?: ItemType[]): ItemNodeData[] {
  const nodes: ItemNodeData[] = []
  items?.forEach((item: any, index) => {
    if (item && typeof item === 'object')
      nodes.push({ key: item.key ?? `tmp-${index}`, props: item })
  })
  return nodes
}
