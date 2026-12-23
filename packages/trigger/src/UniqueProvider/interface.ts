import type { CSSMotionProps } from '@v-c/util/dist/utils/transition'
import type { CSSProperties } from 'vue'
import type { UniqueShowOptions } from '../context'
import type { AlignType, ArrowPos } from '../interface'

export interface UniqueProviderProps {
  /** Additional handle options data to do the customize info */
  postTriggerProps?: (options: UniqueShowOptions) => UniqueShowOptions
}

export interface UniqueContainerProps {
  prefixCls: string // ${prefixCls}-unique-container
  isMobile: boolean
  ready: boolean
  open: boolean
  align: AlignType
  offsetR: number
  offsetB: number
  offsetX: number
  offsetY: number
  arrowPos?: ArrowPos
  popupSize?: { width: number, height: number }
  motion?: CSSMotionProps
  uniqueContainerClassName?: string
  uniqueContainerStyle?: CSSProperties
}
