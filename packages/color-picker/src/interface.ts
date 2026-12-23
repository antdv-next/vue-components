import type { CSSProperties, VNode } from 'vue'
import type { Color } from './color'

export interface HSB {
  h: number | string
  s: number | string
  b: number | string
}

export interface RGB {
  r: number | string
  g: number | string
  b: number | string
}

export interface HSBA extends HSB {
  a: number
}

export interface RGBA extends RGB {
  a: number
}

export type ColorGenInput<T = Color>
  = | string
    | number
    | RGB
    | RGBA
    | HSB
    | HSBA
    | T

export type ColorValueType<T = Color>
  = | T
    | string

export type ColorFormatType = 'hex' | 'rgb' | 'hsb'

export type HsbaColorType = 'hue' | 'alpha'

export interface TransformOffset {
  x: number
  y: number
}

export interface ColorPickerLocale {
  picker?: string
  pickerDescription?: string
  hue?: string
  alpha?: string
  saturation?: string
  brightness?: string
}

export interface BaseColorPickerProps {
  color: Color
  prefixCls?: string
  disabled?: boolean
  locale?: ColorPickerLocale
  onChange?: (
    color: ColorValueType,
    info?: { type?: HsbaColorType, value?: number },
  ) => void
  onChangeComplete?: (
    value: ColorValueType,
    info?: { type?: HsbaColorType, value?: number },
  ) => void
}

export interface BaseSliderProps {
  'prefixCls': string
  'colors': { percent: number, color: string }[]
  'min'?: number
  'max'?: number
  'value': number
  'disabled': boolean
  'onChange': (value: number) => void
  'onChangeComplete': (value: number) => void
  'type': HsbaColorType
  'color': Color
  'aria-label'?: string
}

export interface Components {
  slider?: VNode<BaseSliderProps>
}

export interface ColorPickerProps extends Omit<BaseColorPickerProps, 'color'> {
  value?: ColorGenInput
  defaultValue?: ColorGenInput
  valueFormat?: ColorFormatType | ((value: Color) => string)
  class?: string
  style?: CSSProperties
  /** Get panel element  */
  panelRender?: (panel: VNode) => VNode
  /** Disabled alpha selection */
  disabledAlpha?: boolean
  components?: Components
}

export interface ColorBlockProps {
  color: string
  prefixCls?: string
  /** Internal usage. Only used in antd ColorPicker semantic structure only */
  innerClassName?: string
  /** Internal usage. Only used in antd ColorPicker semantic structure only */
  innerStyle?: CSSProperties
}
