import type { CommonInputProps } from '@v-c/input'
import type { TextAreaProps } from '@v-c/textarea'
import type { VueNode } from '@v-c/util/dist/type'
import type { CSSProperties } from 'vue'
import type { filterOption as defaultFilterOption, validateSearch as defaultValidateSearch } from './util'

type BaseTextareaAttrs = Omit<
  TextAreaProps,
    'prefix' | 'onChange' | 'onSelect' | 'showCount' | 'classNames'
>

export type Placement = 'top' | 'bottom'
export type Direction = 'ltr' | 'rtl'

export interface OptionProps {
  value?: string
  key?: string
  disabled?: boolean
  class?: string
  style?: CSSProperties
}

export interface DataDrivenOptionProps extends OptionProps {
  label?: VueNode
}

export interface MentionsProps extends BaseTextareaAttrs {
  id?: string
  autoFocus?: boolean
  className?: string
  defaultValue?: string
  notFoundContent?: VueNode
  split?: string
  transitionName?: string
  placement?: Placement
  direction?: Direction
  prefix?: string | string[]
  prefixCls?: string
  value?: string
  silent?: boolean
  filterOption?: false | typeof defaultFilterOption
  validateSearch?: typeof defaultValidateSearch
  onChange?: (text: string) => void
  onSelect?: (option: OptionProps, prefix: string) => void
  onSearch?: (text: string, prefix: string) => void
  onFocus?: (e: FocusEvent) => void
  onBlur?: (e: FocusEvent) => void
  getPopupContainer?: () => HTMLElement
  popupClassName?: string
  options?: DataDrivenOptionProps[]
  classNames?: CommonInputProps['classNames'] & {
    mentions?: string
    textarea?: string
    popup?: string
  }
  styles?: {
    suffix?: CSSProperties
    textarea?: CSSProperties
    popup?: CSSProperties
  }
  onPopupScroll?: (event: UIEvent) => void
  /**
   * Customize the dropdown menu rendering
   * @param menu The default dropdown menu
   * @returns The customized dropdown menu
   */
  popupRender?: (menu: VueNode) => VueNode
  rows?: HTMLTextAreaElement['rows']
}

export interface MentionsRef {
  focus: VoidFunction
  blur: VoidFunction

  /** @deprecated It may not work as expected */
  textarea: HTMLTextAreaElement | null

  nativeElement: HTMLElement
}

export interface InternalMentionsProps extends MentionsProps {
  /** The options that are passed as children, see `useSlotData`. */
  slotOptions: {
    data: { readonly value: DataDrivenOptionProps[] }
    activate: () => void
  }
}
