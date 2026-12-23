import type { ActionType, AlignType, TriggerProps, TriggerRef } from '@v-c/trigger'
import type { VueNode } from '@v-c/util/dist/type'
import type { CSSProperties } from 'vue'

export type SemanticName = 'root' | 'arrow' | 'container' | 'uniqueContainer'

export interface ContentProps {
  prefixCls?: string
  id?: string
  classNames?: TooltipProps['classNames']
  styles?: TooltipProps['styles']
  className?: string
  style?: CSSProperties
}

export interface TooltipProps
  extends Pick<
    TriggerProps,
    | 'onPopupAlign'
    | 'builtinPlacements'
    | 'disabled'
    | 'fresh'
    | 'mouseLeaveDelay'
    | 'mouseEnterDelay'
    | 'prefixCls'
    | 'forceRender'
    | 'popupVisible'
  > {
  // Style
  classNames?: Partial<Record<SemanticName, string>>
  styles?: Partial<Record<SemanticName, CSSProperties>>

  /** Config popup motion */
  motion?: TriggerProps['popupMotion']

  // Rest
  trigger?: ActionType | ActionType[]
  defaultVisible?: boolean
  visible?: boolean
  placement?: string

  onVisibleChange?: (visible: boolean) => void
  afterVisibleChange?: (visible: boolean) => void
  /** Content of the popup, unless there is an `overlay` slot */
  overlay?: (() => VueNode) | VueNode

  getTooltipContainer?: (node: HTMLElement) => HTMLElement
  destroyOnHidden?: boolean
  align?: AlignType
  showArrow?: TriggerProps['arrow']
  arrowContent?: VueNode
  id?: string

  zIndex?: number

  /**
   * Configures Tooltip to reuse the background for transition usage.
   * This is an experimental API and may not be stable.
   */
  unique?: TriggerProps['unique']
}

export interface TooltipRef extends TriggerRef {}

export interface TooltipSlots {
  /** The target: a single element or component. */
  default?: (props: { open: boolean }) => any
  /** Replaces the `overlay` prop. */
  overlay?: () => any
}
