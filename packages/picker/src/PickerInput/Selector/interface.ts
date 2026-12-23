import type { InternalMode, RenderableNode, SelectorProps } from '../../interface'
import type { CustomTagProps, SelectorIdType } from '../interface'

// =========================== Icon ===========================
export interface IconProps {
  icon?: RenderableNode
}

export interface ClearIconProps {
  icon?: RenderableNode
  label?: string
  tabIndex?: number
  onClear: VoidFunction
  onBlur?: (event: FocusEvent) => void
  onKeyDown?: (event: KeyboardEvent) => void
}

// ========================== Input ===========================
export interface InputProps {
  /** Attributes of the native input. The wrapper gets the `class` as well. */
  inputAttrs?: Record<string, any>
  autoComplete?: string
  onFocus?: (e: FocusEvent) => void
  onBlur?: (e: FocusEvent) => void
  onKeyDown?: (e: KeyboardEvent) => void
  /** The mask */
  format?: string
  validateFormat: (value: string) => boolean
  active?: boolean
  /** Used for single picker only */
  showActiveCls?: boolean
  suffix?: RenderableNode
  value?: string
  onChange: (value: string) => void
  onSubmit: VoidFunction
  /** Meaning current is from the hover cell getting the placeholder text */
  helped?: boolean
  /**
   * Trigger when input need additional help.
   * Like open the popup for interactive.
   */
  onHelp: () => void
  preserveInvalidOnBlur?: boolean
  invalid?: boolean
}

export interface InputRef {
  nativeElement?: HTMLDivElement
  inputElement?: HTMLInputElement
  focus: (options?: FocusOptions) => void
  blur: () => void
}

// ========================= Selector =========================
/**
 * `state` is one object for the whole life of a picker, whose values are read where they are
 * needed. So hovering a cell renders the input that shows it, and nothing around.
 */
export interface SelectorComponentProps<State> {
  state: State
  /** Tells the trigger which element the popup belongs to */
  onRoot?: (element: HTMLElement | null) => void
  onTriggerClick?: (event: MouseEvent) => void
}

export interface SingleSelectorProps<DateType extends object = any> extends SelectorProps<DateType> {
  id?: string
  value?: DateType[]
  onChange: (date: DateType[], source?: 'input' | 'remove') => void

  internalPicker: InternalMode

  disabled?: boolean

  /** All the field show as `placeholder` */
  allHelp?: boolean

  placeholder?: string

  // Invalid
  invalid?: boolean
  onInvalid: (valid: boolean) => void

  removeIcon?: RenderableNode

  // Vue specific
  maxTagCount?: number | 'responsive'
  multiple?: boolean
  tagRender?: (props: CustomTagProps<DateType>) => any
}

export interface RangeSelectorProps<DateType = any> extends SelectorProps<DateType> {
  id?: SelectorIdType
  activeIndex: number | null
  separator?: RenderableNode
  value?: [DateType?, DateType?]
  onChange: (date: DateType, index?: number) => void
  disabled: [boolean, boolean]
  allHelp: boolean
  placeholder?: string | [string, string]
  invalid: [boolean, boolean]
  onActiveInfo: (
    info: [activeInputLeft: number, activeInputRight: number, selectorWidth: number],
  ) => void
}

export interface RangeSelectorRef {
  nativeElement?: HTMLDivElement
  startInput?: HTMLInputElement
  endInput?: HTMLInputElement
  focus: (index?: number | (FocusOptions & { index?: number })) => void
  blur: VoidFunction
}

// ====================== Multiple Dates ======================
export interface MultipleDatesProps<DateType extends object = any> {
  prefixCls: string
  value: DateType[]
  onRemove: (value: DateType) => void
  removeIcon?: RenderableNode
  formatDate: (date: DateType) => string
  disabled?: boolean
  placeholder?: RenderableNode
  maxTagCount?: number | 'responsive'
  tagRender?: (props: CustomTagProps<DateType>) => any
}
