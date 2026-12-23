import type { Component, Ref, Slots } from 'vue'
import type { MenuProps } from '../interface'
import type { KeyRecords } from './useKeyRecords'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { h, setBlockTracking, shallowRef } from 'vue'
import InheritableContextProvider from '../context/InheritableContextProvider.vue'
import SubMenu from '../SubMenu/index.vue'
import { parseItems } from '../utils/nodeUtil'

export interface MenuNodesOptions {
  /** Whether an item stays closed because it does not fit. `undefined` if the items never overflow. */
  isOverflowed: (index: number) => boolean | undefined
  /** The props of the sub menu with the items that do not fit. */
  getRestProps: (count: number, omittedCount: number) => Record<string, any>
}

export interface MenuNodes {
  /** The items with their `key` and `props`, whether they fit or not. */
  childList: Readonly<Ref<any[]>>
  /** What `Overflow` renders. */
  getData: () => any[]
  /** Measure child list for path registration */
  getMeasureNodes?: () => any[]
  renderRawItem?: (node: any) => any
  renderRawRest?: (omitItems: any[]) => any
  // ======================== Vapor ========================
  itemKey?: string
  ItemNode?: Component
  /** Whether child elements are to be rendered as they are. */
  hasChildren?: () => boolean
  registerChildPath?: KeyRecords['registerPath']
  unregisterChildPath?: KeyRecords['unregisterPath']
}

/**
 * The items of a menu, from the prop or the slot. In the Virtual DOM they are vnodes, made on
 * every render of the menu, as nothing tells when a child element is another one. Vapor uses
 * `useMenuNodes.vapor.ts` in its place, which renders the slots of `Overflow` instead.
 */
export default function useMenuNodes(props: MenuProps, slots: Slots, _records: KeyRecords, options: MenuNodesOptions): MenuNodes {
  const childList = shallowRef<any[]>([])
  let children: any[] = []

  /** Call it once per render, before the others. */
  function getData() {
    // A template calls this with its block open, which collects every component vnode that is
    // created, and one that is never rendered itself would break the next patch.
    setBlockTracking(-1)
    try {
      children = filterEmpty(slots.default?.())
      childList.value = parseItems(children, props.items, [], props._internalComponents || {}, props.prefixCls, props)
    }
    finally {
      setBlockTracking(1)
    }

    if (options.isOverflowed(0) === undefined) {
      return childList.value
    }

    // Need wrap for overflow dropdown that do not response for open
    return childList.value.map((child, index) => h(
      InheritableContextProvider,
      { key: child.key, overflowDisabled: options.isOverflowed(index) },
      () => child,
    ))
  }

  // We use origin list since wrapped list use context to prevent open
  const renderRawRest = (omitItems: any[]) => {
    const len = omitItems.length
    return h(SubMenu, options.getRestProps(childList.value.length, len), () => len ? childList.value.slice(-len) : null)
  }

  return {
    childList,
    getData,
    getMeasureNodes: () => parseItems(children, props.items, [], {}, props.prefixCls),
    renderRawItem: (node: any) => node,
    renderRawRest,
  }
}
