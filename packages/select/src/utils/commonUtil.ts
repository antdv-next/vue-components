import type { VueNode } from '@v-c/util/dist/type'
import type { DisplayValueType } from '../interface'
import { isVNode } from 'vue'

export function toArray<T>(value: T | T[] | null | undefined): T[] {
  if (value === null || value === undefined) {
    return []
  }
  return Array.isArray(value) ? value : [value]
}

function isTitleType(title: any) {
  return ['string', 'number'].includes(typeof title)
}

export function injectPropsWithOption(option: any): any {
  return { ...option }
}

export function toVueNode(value: VueNode | VueNode[]): VueNode[] {
  return toArray(value)
}

export function getTitle(item: DisplayValueType): string | undefined {
  let title: string | undefined
  if (item) {
    if (isTitleType(item.title)) {
      title = (item as any).title.toString()
    }
    else if (isTitleType(item.label)) {
      title = (item as any).label.toString()
    }
  }

  return title
}

/** A `v-if` gives a node of the user another key, unless it is bound next to it. */
export function getNodeKey(node: any): PropertyKey | undefined {
  return isVNode(node) ? node.key ?? undefined : undefined
}

/** Whether it is there already, while a tag or a component still has to be created */
export function isCreatedNode(node: any): boolean {
  return isVNode(node)
    || (typeof Node !== 'undefined' && node instanceof Node)
    // What `createNode` returns in Vapor
    || (!!node && typeof node === 'object' && 'block' in node)
}

export const isClient
  = typeof window !== 'undefined' && window.document && window.document.documentElement

/** Is client side and not jsdom */
export const isBrowserClient = typeof process !== 'undefined' && process.env?.NODE_ENV !== 'test' && isClient

/** combo mode no value judgment function */
export function isComboNoValue(value: any): boolean {
  return !value && value !== 0
}
