import type { PortalProps } from '@v-c/portal'
import type { ResizeObserverProps } from '@v-c/resize-observer'
import type { CSSMotionProps } from '@v-c/util/dist/utils/transition'
import type { CSSProperties } from 'vue'
import type { AlignType, ArrowPos, ArrowTypeOuter, MobileConfig, TriggerProps } from '../interface'

export interface PopupProps {
  onEsc?: PortalProps['onEsc']
  prefixCls: string
  className?: string
  style?: CSSProperties
  popup?: TriggerProps['popup']
  /** Another value calls `popup` again, in case it depends on what is not reactive. */
  renewCount?: number
  target: HTMLElement
  onMouseEnter?: (e: MouseEvent) => void
  onMouseLeave?: (e: MouseEvent) => void
  onPointerEnter?: (e: PointerEvent) => void
  onPointerDownCapture?: (e: PointerEvent) => void
  zIndex?: number

  mask?: boolean
  onVisibleChanged: (visible: boolean) => void

  // Arrow
  align?: AlignType
  arrow?: ArrowTypeOuter | boolean
  arrowPos: ArrowPos

  // Open
  open: boolean
  /** Tell Portal that should keep in screen. e.g. should wait all motion end */
  keepDom: boolean
  fresh?: boolean

  // Click
  onClick?: (e: MouseEvent) => void

  // Motion
  motion?: CSSMotionProps
  maskMotion?: CSSMotionProps

  // Portal
  forceRender?: boolean
  getPopupContainer?: TriggerProps['getPopupContainer']
  autoDestroy?: boolean
  portal: any

  // Align
  ready: boolean
  offsetX: number
  offsetY: number
  offsetR: number
  offsetB: number
  onAlign: VoidFunction
  onPrepare: (element?: Element) => Promise<void>

  // stretch
  stretch?: string
  targetWidth?: number
  targetHeight?: number

  // Resize
  onResize?: ResizeObserverProps['onResize']

  // Mobile
  mobile?: MobileConfig
}

export interface ArrowProps {
  prefixCls: string
  align: AlignType
  arrow: ArrowTypeOuter
  arrowPos: ArrowPos
}

export interface MaskProps {
  prefixCls: string
  open?: boolean
  zIndex?: number
  mask?: boolean

  // Motion
  motion?: CSSMotionProps

  mobile?: boolean
}
