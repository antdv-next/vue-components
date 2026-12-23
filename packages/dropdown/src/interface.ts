import type {
  ActionType,
  AlignType,
  AnimationType,
  BuildInPlacements,
  TriggerProps,
} from '@v-c/trigger'
import type { VueNode } from '@v-c/util/dist/type'
import type { CSSProperties } from 'vue'
import type Placements from './placements'

export interface DropdownProps
  extends Pick<
    TriggerProps,
    | 'getPopupContainer'
    | 'mouseEnterDelay'
    | 'mouseLeaveDelay'
    | 'onPopupAlign'
    | 'builtinPlacements'
    | 'autoDestroy'
  > {
  minOverlayWidthMatchTrigger?: boolean
  arrow?: boolean
  onOpenChange?: (open: boolean) => void
  /** @deprecated Use `onOpenChange` instead */
  onVisibleChange?: (visible: boolean) => void
  onOverlayClick?: (e: Event) => void
  prefixCls?: string
  transitionName?: string
  overlayClassName?: string
  openClassName?: string
  animation?: AnimationType
  align?: AlignType
  overlayStyle?: CSSProperties
  placement?: keyof typeof Placements
  placements?: BuildInPlacements
  /** Content of the popup, unless there is an `overlay` slot */
  overlay?: (() => VueNode) | VueNode
  trigger?: ActionType | ActionType[]
  alignPoint?: boolean
  showAction?: ActionType[]
  hideAction?: ActionType[]
  open?: boolean
  /** @deprecated Use `open` instead */
  visible?: boolean
  autoFocus?: boolean
}

export type OverlayProps = Pick<
  DropdownProps,
    'overlay' | 'arrow' | 'prefixCls'
>

export interface DropdownSlots {
  /** The target: a single element or component. */
  default?: () => any
  /** Replaces the `overlay` prop: a single element or component, which may expose `focus`. */
  overlay?: () => any
}
