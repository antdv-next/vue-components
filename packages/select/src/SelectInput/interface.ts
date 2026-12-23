import type { VueNode } from '@v-c/util/dist/type'
import type { InputHTMLAttributes, StyleValue } from 'vue'
import type { ComponentsConfig } from '../hooks/useComponents'
import type { DisplayValueType, Mode, RenderNode } from '../interface'

export interface SelectInputRef {
  focus: (options?: FocusOptions) => void
  blur: () => void
  nativeElement: HTMLDivElement
}

export interface SelectInputProps {
  prefixCls: string
  prefix?: VueNode
  suffix?: VueNode
  clearIcon?: VueNode
  clearLabel?: string
  clearTabIndex?: number
  removeIcon?: RenderNode
  multiple?: boolean
  displayValues: DisplayValueType[]
  placeholder?: VueNode
  searchValue?: string
  activeValue?: string
  mode?: Mode
  autoClearSearchValue?: boolean
  onSearch?: (searchText: string, fromTyping: boolean, isCompositing: boolean) => void
  onSearchSubmit?: (searchText: string) => void
  onInputBlur?: () => void
  onClearMouseDown?: (event: MouseEvent) => void
  onInputKeyDown?: (event: KeyboardEvent) => void
  onSelectorRemove?: (value: DisplayValueType) => void
  maxLength?: number
  autoFocus?: boolean
  autoComplete?: string
  /** Check if `tokenSeparators` contains `\n` or `\r\n` */
  tokenWithEnter?: boolean
  // Add other props that need to be passed through
  className?: string
  style?: StyleValue
  focused?: boolean
  components: ComponentsConfig
  // Events
  onFocus?: (event: FocusEvent) => void
  onBlur?: (event: FocusEvent) => void
  onKeyDown?: (event: KeyboardEvent) => void
  onKeyUp?: (event: KeyboardEvent) => void
  onMouseDown?: (event: MouseEvent) => void
}

export interface InputProps {
  id?: string
  readOnly?: boolean
  value?: string
  onChange?: (event: Event) => void
  onKeyDown?: (event: KeyboardEvent) => void
  onFocus?: (event: FocusEvent) => void
  onBlur?: (event: FocusEvent) => void
  placeholder?: string
  className?: string
  style?: Record<string, any>
  maxLength?: number
  /** width always match content width */
  syncWidth?: boolean
  /** autoComplete for input */
  autoComplete?: string
}

export interface InputRef {
  input: HTMLInputElement
}

export interface SharedContentProps {
  inputProps: InputHTMLAttributes
}

export interface PlaceholderProps {
  show?: boolean
}
