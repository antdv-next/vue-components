import type { Key } from '@v-c/util/dist/type'
import type { CSSProperties, VNode } from 'vue'
import type { ScrollOffset } from './hooks/useScrollTo'

export type RenderFunc<T> = (
  item: T,
  index: number,
  props: { style: CSSProperties, offsetX: number },
) => VNode

export interface SharedConfig<T> {
  getKey: (item: T) => Key
}

export type GetKey<T> = (item: T) => Key

export type GetSize = (startKey: Key, endKey?: Key) => { top: number, bottom: number }

export interface ExtraRenderInfo {
  /** Virtual list start line */
  start: number
  /** Virtual list end line */
  end: number
  /** Is current in virtual render */
  virtual: boolean
  /** Used for `scrollWidth` tell the horizontal offset */
  offsetX: number
  /**
   * Current vertical scrollTop of the holder element.
   * holder 元素当前真实的纵向 `scrollTop`，表示视口滚动到了哪里。
   */
  scrollTop: number;
  offsetY: number

  rtl: boolean

  getSize: GetSize
}

export interface InnerProps {
  role?: string
  id?: string
}

export type ScrollBarDirectionType = 'ltr' | 'rtl'

export interface ScrollBarProps {
  prefixCls: string
  scrollOffset: number
  scrollRange: number
  rtl: boolean
  onScroll: (scrollOffset: number, horizontal?: boolean) => void
  onStartMove: () => void
  onStopMove: () => void
  horizontal?: boolean
  style?: CSSProperties
  thumbStyle?: CSSProperties
  spinSize: number
  containerSize: number
  showScrollBar?: boolean | 'optional'
}

export interface ScrollBarRef {
  delayHidden: () => void
}

export interface ScrollInfo {
  x: number
  y: number
}

export type ScrollTo = (arg?: number | ScrollConfig | null) => void

export interface ListRef {
  nativeElement?: HTMLDivElement
  scrollTo: ScrollTo
  getScrollInfo: () => ScrollInfo
}

export interface ScrollPos {
  left?: number
  top?: number
}

export interface ScrollTarget {
  index?: number
  key?: Key
  align?: 'top' | 'bottom' | 'auto'
  offset?: ScrollOffset
}

export type ScrollConfig = ScrollTarget | ScrollPos

export interface ListProps {
  prefixCls?: string
  data?: any[]
  height?: number
  itemHeight?: number
  fullHeight?: boolean
  itemKey: Key | ((item: any) => Key)
  component?: string
  virtual?: boolean
  direction?: ScrollBarDirectionType
  /**
   * By default `scrollWidth` is same as container.
   * When set this, it will show the horizontal scrollbar and
   * `scrollWidth` will be used as the real width instead of container width.
   * When set, `virtual` will always be enabled.
   */
  scrollWidth?: number
  styles?: {
    horizontalScrollBar?: CSSProperties
    horizontalScrollBarThumb?: CSSProperties
    verticalScrollBar?: CSSProperties
    verticalScrollBarThumb?: CSSProperties
  }
  showScrollBar?: boolean | 'optional'
  onScroll?: (e: Event) => void
  onVirtualScroll?: (info: ScrollInfo) => void
  onVisibleChange?: (visibleList: any[], fullList: any[]) => void
  innerProps?: InnerProps
  /** Rendered after the rows. Whatever it reads from `info` makes it run again. */
  extraRender?: (info: ExtraRenderInfo) => any
}

export interface ListRow<T = any> {
  item: T
  index: number
}
