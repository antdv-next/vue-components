import type { Key, VueNode } from '@v-c/util/dist/type'
import type { CSSProperties } from 'vue'

export interface OverflowProps<ItemType = any> {
  prefixCls?: string
  class?: any
  style?: CSSProperties
  data?: ItemType[]
  itemKey?: Key | ((item: ItemType) => Key)
  /** Used for `responsive`. It will limit render node to avoid perf issue */
  itemWidth?: number
  renderItem?: (item: ItemType, info: { index: number }) => VueNode
  /** @private Do not use in your production. Render raw node that need wrap Item by developer self */
  renderRawItem?: (item: ItemType, index: number) => VueNode
  maxCount?: number | 'responsive' | 'invalidate'
  renderRest?: VueNode | ((omittedItems: ItemType[]) => VueNode)
  /** @private Do not use in your production. Render raw node that need wrap Item by developer self */
  renderRawRest?: (omittedItems: ItemType[]) => VueNode
  prefix?: any
  suffix?: any
  component?: any
  itemComponent?: any

  /** @private This API may be refactor since not well design */
  onVisibleChange?: (visibleCount: number) => void

  /** When set to `full`, ssr will render full items by default and remove at client side */
  ssr?: 'full'
}

/** Slots that a template can use. The render functions work as slots of the same name too, with the same arguments. */
export interface OverflowSlots<ItemType = any> {
  default?: () => any
  prefix?: () => any
  suffix?: () => any
  /** `renderItem`, with an object to destructure */
  item?: (props: { item: ItemType, index: number }) => any
  /** @private `renderRawItem`, with an object to destructure */
  rawItem?: (props: { item: ItemType, index: number }) => any
  /** `renderRest`, with an object to destructure */
  rest?: (props: { omittedItems: ItemType[] }) => any
  /** @private `renderRawRest`, with an object to destructure */
  rawRest?: (props: { omittedItems: ItemType[] }) => any
}

export interface ItemProps {
  prefixCls: string
  item?: any
  class?: any
  style?: CSSProperties
  renderItem?: (item: any, info: { index: number }) => VueNode
  responsive?: boolean
  responsiveDisabled?: boolean
  itemKey?: Key
  registerSize: (key: Key, width: number | null) => void
  display?: boolean
  order: number
  component?: any
  invalidate?: boolean
}
