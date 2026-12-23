import type { ValueType } from '@v-c/mini-decimal'
import type { AllowClearConfig } from '@v-c/util'
import type { InputFocusOptions } from '@v-c/util/dist/Dom/focus'

export type { ValueType }

type SemanticName = 'root' | 'actions' | 'input' | 'action' | 'prefix' | 'suffix' | 'clear'

export interface InputNumberProps<T extends ValueType = ValueType> {
  mode?: 'input' | 'spinner'
  prefixCls?: string
  class?: any
  className?: string
  style?: any
  classNames?: Partial<Record<SemanticName, string>>
  styles?: Partial<Record<SemanticName, any>>
  min?: T
  max?: T
  step?: ValueType
  defaultValue?: T
  value?: T | null
  disabled?: boolean
  readOnly?: boolean
  prefix?: any
  suffix?: any
  allowClear?: boolean | AllowClearConfig
  upHandler?: any
  downHandler?: any
  keyboard?: boolean
  changeOnWheel?: boolean
  controls?: boolean
  parser?: (displayValue: string | undefined) => T
  formatter?: (value: T | undefined, info: { userTyping: boolean, input: string }) => string
  precision?: number
  decimalSeparator?: string
  onInput?: (text: string) => void
  onChange?: (value: T | null) => void
  onClear?: () => void
  onPressEnter?: (e: KeyboardEvent) => void
  onStep?: (value: T, info: { offset: ValueType, type: 'up' | 'down', emitter: 'handler' | 'keyboard' | 'wheel' }) => void
  changeOnBlur?: boolean
  tabIndex?: number
  onMouseDown?: (event: MouseEvent) => void
  onClick?: (event: MouseEvent) => void
  onMouseUp?: (event: MouseEvent) => void
  onMouseLeave?: (event: MouseEvent) => void
  onMouseMove?: (event: MouseEvent) => void
  onMouseEnter?: (event: MouseEvent) => void
  onMouseOut?: (event: MouseEvent) => void
  onFocus?: (event: FocusEvent) => void
  onBlur?: (event: FocusEvent) => void
  onKeyDown?: (event: KeyboardEvent) => void
  onKeyUp?: (event: KeyboardEvent) => void
  onCompositionStart?: (event: CompositionEvent) => void
  onCompositionEnd?: (event: CompositionEvent) => void
  onBeforeInput?: (event: InputEvent) => void
  stringMode?: boolean
  placeholder?: string
}

export interface InputNumberRef extends HTMLInputElement {
  focus: (options?: InputFocusOptions) => void
  blur: () => void
  nativeElement: HTMLElement | null
  input: HTMLInputElement | null
}

export interface StepHandlerProps {
  prefixCls: string
  action: 'up' | 'down'
  disabled?: boolean
  className?: string
  style?: Record<string, any>
  onStep: (up: boolean, emitter: 'handler' | 'keyboard' | 'wheel') => void
}
