import type { VueNode } from '@v-c/util/dist/type'
import type { CSSMotionProps } from '@v-c/util/dist/utils/transition'
import type { CSSProperties } from 'vue'

export type Placement
  = | 'top'
    | 'left'
    | 'right'
    | 'bottom'
    | 'topLeft'
    | 'topRight'
    | 'bottomLeft'
    | 'bottomRight'
    | 'leftTop'
    | 'leftBottom'
    | 'rightTop'
    | 'rightBottom'

export type AlignPointTopBottom = 't' | 'b' | 'c'
export type AlignPointLeftRight = 'l' | 'r' | 'c'

/** Two char of 't' 'b' 'c' 'l' 'r'. Example: 'lt' */
export type AlignPoint = `${AlignPointTopBottom}${AlignPointLeftRight}`

export type OffsetType = number | `${number}%`

export interface AlignType {
  /**
   * move point of source node to align with point of target node.
   * Such as ['tr','cc'], align top right point of source node with center point of target node.
   * Point can be 't'(top), 'b'(bottom), 'c'(center), 'l'(left), 'r'(right)
   */
  points?: (string | AlignPoint)[]

  /**
   * @private Do not use in your production code
   */
  _experimental?: Record<string, any>

  /**
   * offset source node by offset[0] in x and offset[1] in y.
   * If offset contains percentage string value, it is relative to sourceNode region.
   */
  offset?: OffsetType[]
  /**
   * offset target node by offset[0] in x and offset[1] in y.
   * If targetOffset contains percentage string value, it is relative to targetNode region.
   */
  targetOffset?: OffsetType[]
  /**
   * If adjustX field is true, will adjust source node in x direction if source node is invisible.
   * If adjustY field is true, will adjust source node in y direction if source node is invisible.
   */
  overflow?: {
    adjustX?: boolean | number
    adjustY?: boolean | number
    shiftX?: boolean | number
    shiftY?: boolean | number
  }
  /** Auto adjust arrow position */
  autoArrow?: boolean
  /**
   * Config visible region check of html node. Default `visible`:
   *  - `visible`:
   *    The visible region of user browser window.
   *    Use `clientHeight` for check.
   *    If `visible` region not satisfy, fallback to `scroll`.
   *  - `scroll`:
   *    The whole region of the html scroll area.
   *    Use `scrollHeight` for check.
   *  - `visibleFirst`:
   *    Similar to `visible`, but if `visible` region not satisfy, fallback to `scroll`.
   */
  htmlRegion?: 'visible' | 'scroll' | 'visibleFirst'

  /**
   * Auto chose position with `top` or `bottom` by the align result
   */
  dynamicInset?: boolean
  /**
   * Whether use css right instead of left to position
   */
  useCssRight?: boolean
  /**
   * Whether use css bottom instead of top to position
   */
  useCssBottom?: boolean
  /**
   * Whether use css transform instead of left/top/right/bottom to position if browser supports.
   * Defaults to false.
   */
  useCssTransform?: boolean
  ignoreShake?: boolean
}

export interface ArrowTypeOuter {
  style?: CSSProperties
  className?: string
  content?: VueNode
}

export interface ArrowPos {
  x?: number
  y?: number
}

export type BuildInPlacements = Record<string, AlignType>

export type StretchType = string

export type ActionType = 'hover' | 'focus' | 'click' | 'contextMenu'

export type AnimationType = string

export type TransitionNameType = string

export interface Point {
  pageX: number
  pageY: number
}

export interface CommonEventHandler {
  remove: () => void
}

export interface MobileConfig {
  mask?: boolean
  /** Set popup motion. You can ref `rc-motion` for more info. */
  motion?: CSSMotionProps
  /** Set mask motion. You can ref `rc-motion` for more info. */
  maskMotion?: CSSMotionProps
}

export interface TriggerRef {
  nativeElement: HTMLElement
  popupElement: HTMLDivElement
  forceAlign: VoidFunction
}

// Removed Props List
// Seems this can be auto
// getDocument?: (element?: HTMLElement) => Document;

// New version will not wrap popup with `rc-trigger-popup-content` when multiple children

export interface TriggerProps {
  action?: ActionType | ActionType[]
  showAction?: ActionType[]
  hideAction?: ActionType[]
  /** Temporarily suppress popup visibility without resetting the current open state. */
  disabled?: boolean

  prefixCls?: string

  zIndex?: number

  onPopupAlign?: (element: HTMLElement, align: AlignType) => void

  stretch?: string

  // ==================== Open =====================
  popupVisible?: boolean
  defaultPopupVisible?: boolean
  onOpenChange?: (visible: boolean) => void
  afterOpenChange?: (visible: boolean) => void
  /** @deprecated Use `onOpenChange` instead */
  onPopupVisibleChange?: (visible: boolean) => void
  /** @deprecated Use `afterOpenChange` instead */
  afterPopupVisibleChange?: (visible: boolean) => void

  // =================== Portal ====================
  getPopupContainer?: ((node: HTMLElement) => HTMLElement) | false
  forceRender?: boolean
  autoDestroy?: boolean

  // ==================== Mask =====================
  mask?: boolean
  maskClosable?: boolean

  // =================== Motion ====================
  /** Set popup motion. You can ref `rc-motion` for more info. */
  popupMotion?: CSSMotionProps
  /** Set mask motion. You can ref `rc-motion` for more info. */
  maskMotion?: CSSMotionProps

  // ==================== Delay ====================
  mouseEnterDelay?: number
  mouseLeaveDelay?: number

  focusDelay?: number
  blurDelay?: number

  // ==================== Popup ====================
  /** Content of the popup, unless there is a `popup` slot */
  popup?: VueNode | (() => VueNode)
  popupPlacement?: string
  builtinPlacements?: BuildInPlacements
  popupAlign?: AlignType
  popupClassName?: string
  /** Pass to `UniqueProvider` UniqueContainer */
  uniqueContainerClassName?: string
  /** Pass to `UniqueProvider` UniqueContainer */
  uniqueContainerStyle?: CSSProperties
  popupStyle?: CSSProperties
  getPopupClassNameFromAlign?: (align: AlignType) => string
  onPopupClick?: (e: MouseEvent) => void

  alignPoint?: boolean // Maybe we can support user pass position in the future

  /**
   * Trigger will memo content when close.
   * This may affect the case if want to keep content update.
   * Set `fresh` to `false` will always keep update.
   */
  fresh?: boolean

  /**
   * Config with UniqueProvider to shared the floating popup.
   */
  unique?: boolean

  // ==================== Arrow ====================
  arrow?: boolean | ArrowTypeOuter

  // // ========================== Mobile ==========================
  /**
   * @private
   * Will replace the config of root props.
   * This will directly trade as mobile view which will not check what real is.
   * This is internal usage currently, do not use in your prod.
   */
  mobile?: MobileConfig
}

export interface TriggerSlots {
  /** The target: a single element or component, which gets the listeners. */
  default?: (props: { open: boolean }) => any
  /**
   * Replaces the default slot by a target that binds them by itself, which is cheaper
   * in Vapor. `setRef` goes to the `ref` of the element, or of a component that exposes it.
   */
  target?: (props: { open: boolean, bind: Record<string, any>, setRef: (node: any) => void }) => any
  /** Replaces the `popup` prop. */
  popup?: () => any
}
