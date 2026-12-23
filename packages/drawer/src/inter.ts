import type { PortalProps } from '@v-c/portal'
import type { KeyboardEventHandler, MouseEventHandler } from '@v-c/util/dist/EventInterface'
import type { CSSMotionProps } from '@v-c/util/dist/utils/transition'
import type { CSSProperties } from 'vue'

export type Placement = 'left' | 'right' | 'top' | 'bottom'

export interface DrawerClassNames {
  mask?: string
  wrapper?: string
  section?: string
  dragger?: string
}

export interface DrawerStyles {
  mask?: CSSProperties
  wrapper?: CSSProperties
  section?: CSSProperties
  dragger?: CSSProperties
}

export interface DrawerPanelEvents {
  onMouseEnter?: MouseEventHandler
  onMouseOver?: MouseEventHandler
  onMouseLeave?: MouseEventHandler
  onClick?: MouseEventHandler
  onKeyDown?: KeyboardEventHandler
  onKeyUp?: KeyboardEventHandler
}

export interface DrawerPanelProps extends DrawerPanelEvents {
  prefixCls: string
  id?: string
}

export interface PushConfig {
  distance?: number | string
}

export interface DrawerPopupProps extends DrawerPanelEvents {
  prefixCls: string
  open?: boolean
  inline?: boolean
  push?: boolean | PushConfig
  forceRender?: boolean
  autoFocus?: boolean
  focusTrap?: boolean
  keyboard?: boolean

  // Root
  rootClassName?: string
  rootStyle?: CSSProperties
  zIndex?: number

  // Drawer
  placement?: Placement
  id?: string

  width?: number | string
  height?: number | string
  /** Size of the drawer (width for left/right placement, height for top/bottom placement) */
  size?: number | string
  /** Maximum size of the drawer */
  maxSize?: number

  // Mask
  mask?: boolean
  maskClosable?: boolean
  maskClassName?: string
  maskStyle?: CSSProperties

  motion?: CSSMotionProps | ((placement: Placement | undefined) => CSSMotionProps)
  maskMotion?: CSSMotionProps

  // Events
  afterOpenChange?: (open: boolean) => void
  onClose?: (e: MouseEvent | KeyboardEvent) => void

  // classNames
  classNames?: DrawerClassNames

  // styles
  styles?: DrawerStyles
  drawerRender?: (node: any) => any

  // resizable
  /** Default size for uncontrolled resizable drawer */
  defaultSize?: number | string
  resizable?:
    | boolean
    | {
      onResize?: (size: number) => void
      onResizeStart?: (size: number) => void
      onResizeEnd?: (size: number) => void
    }

}

export interface DrawerProps extends Omit<DrawerPopupProps, 'prefixCls' | 'inline'>, DrawerPanelEvents {
  prefixCls?: string
  open?: boolean
  onClose?: (e: MouseEvent | KeyboardEvent) => void
  destroyOnHidden?: boolean
  getContainer?: PortalProps['getContainer']
  panelRef?: any
  wrapperClassName?: string
  classNames?: DrawerClassNames
  styles?: DrawerStyles
  focusTriggerAfterClose?: boolean
}
