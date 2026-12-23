import type { AlignType, BuildInPlacements } from '@v-c/trigger'
import type { CSSProperties } from 'vue'

export interface PickerTriggerProps {
  popupStyle?: CSSProperties
  transitionName?: string
  getPopupContainer?: (node: HTMLElement) => HTMLElement
  popupAlign?: AlignType
  range?: boolean
  popupClassName?: string
  placement?: string
  builtinPlacements?: BuildInPlacements
  direction?: 'ltr' | 'rtl'
  visible?: boolean
  onClose?: () => void
}

export interface PickerTriggerSlots {
  /** The selector, which has to call `onClick` and tell its root element with `onRoot` */
  default?: (props: {
    onRoot: (element: HTMLElement | null) => void
    onClick?: (event: MouseEvent) => void
  }) => any
  popup?: () => any
}
