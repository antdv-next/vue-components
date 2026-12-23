import type { CSSProperties } from 'vue'

export type Direction = 'rtl' | 'ltr' | 'ttb' | 'btt'

export type OnStartMove = (
  e: MouseEvent | TouchEvent,
  valueIndex: number,
  startValues?: number[],
) => void

export type AriaValueFormat = (value: number) => string

export type SemanticName = 'tracks' | 'track' | 'rail' | 'handle' | 'marks' | 'mark'

export type SliderClassNames = Partial<Record<SemanticName, string>>

export type SliderStyles = Partial<Record<SemanticName, CSSProperties>>

export interface MarkObj {
  style?: CSSProperties
  label?: any
}

export interface InternalMarkObj extends MarkObj {
  value: number
}

export interface HandlesRef {
  focus: (index: number) => void
  hideHelp: VoidFunction
}

export interface RangeConfig {
  editable?: boolean
  draggableTrack?: boolean
  /** Set min count when `editable` */
  minCount?: number
  /** Set max count when `editable` */
  maxCount?: number
}

export interface RenderProps {
  index: number | null
  prefixCls: string
  value: number
  dragging: boolean
  draggingDelete: boolean
  node: any
}

export type ValueType = number | number[]

export interface SliderProps<Value extends ValueType = ValueType> {
  prefixCls?: string
  className?: string
  style?: CSSProperties

  classNames?: SliderClassNames
  styles?: SliderStyles

  id?: string

  // Status
  /**
   * `boolean` disables the whole slider (legacy). `boolean[]` disables a
   * specific handle by index (rc-slider#1069); missing entries are treated
   * as `false`. Disabled handles act as fixed anchors enabled handles
   * cannot cross or push past.
   */
  disabled?: boolean | boolean[]
  keyboard?: boolean
  autoFocus?: boolean
  onFocus?: (e: FocusEvent) => void
  onBlur?: (e: FocusEvent) => void

  // Value
  range?: boolean | RangeConfig
  /** @deprecated Use `range.minCount` or `range.maxCount` to handle this */
  count?: number
  min?: number
  max?: number
  step?: number | null
  value?: Value | null
  defaultValue?: Value | null
  onChange?: (value: Value) => void
  /** @deprecated It's always better to use `onChange` instead */
  onBeforeChange?: (value: Value) => void
  /** @deprecated Use `onChangeComplete` instead */
  onAfterChange?: (value: Value) => void
  onChangeComplete?: (value: Value) => void

  // Cross
  allowCross?: boolean
  pushable?: boolean | number

  // Direction
  reverse?: boolean
  vertical?: boolean

  // Style
  included?: boolean
  startPoint?: number
  /** @deprecated Please use `styles.track` instead */
  trackStyle?: CSSProperties | CSSProperties[]
  /** @deprecated Please use `styles.handle` instead */
  handleStyle?: CSSProperties | CSSProperties[]
  /** @deprecated Please use `styles.rail` instead */
  railStyle?: CSSProperties
  dotStyle?: CSSProperties | ((dotValue: number) => CSSProperties)
  activeDotStyle?: CSSProperties | ((dotValue: number) => CSSProperties)

  // Decorations
  marks?: Record<string | number, any | MarkObj>
  dots?: boolean

  // Components
  handleRender?: (props: RenderProps) => any
  activeHandleRender?: (props: RenderProps) => any
  track?: boolean

  // Accessibility
  tabIndex?: number | number[]
  ariaLabelForHandle?: string | string[]
  ariaLabelledByForHandle?: string | string[]
  ariaDescribedByForHandle?: string | string[]
  ariaRequired?: boolean
  ariaInvalid?: boolean
  ariaValueTextFormatterForHandle?: AriaValueFormat | AriaValueFormat[]
}

export interface SliderRef {
  focus: () => void
  blur: () => void
}
