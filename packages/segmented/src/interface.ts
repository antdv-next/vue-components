import type { ChangeEvent } from '@v-c/util/dist/EventInterface'
import type { VueNode } from '@v-c/util/dist/type'
import type { CSSProperties } from 'vue'

export type SemanticName = 'item' | 'label'
export type SegmentedValue = string | number

export type SegmentedRawOption = SegmentedValue

export interface SegmentedLabeledOption<ValueType = SegmentedRawOption> {
  class?: string
  disabled?: boolean
  label: VueNode
  value: ValueType
  /**
   * html `title` property for label
   */
  title?: string
}

export type ItemRender = (
  node: VueNode,
  info: { item: SegmentedLabeledOption },
) => VueNode

export type SegmentedOptions<T = SegmentedRawOption> = (
  | T
  | SegmentedLabeledOption<T>
)[]

export interface SegmentedProps {
  // The compiler finds no runtime type for a generic type without its argument
  options: SegmentedOptions<SegmentedRawOption>
  defaultValue?: SegmentedValue
  value?: SegmentedValue
  onChange?: (value: SegmentedValue) => void
  disabled?: boolean
  prefixCls?: string
  direction?: 'ltr' | 'rtl'
  motionName?: string
  vertical?: boolean
  name?: string
  classNames?: Partial<Record<SemanticName, string>>
  styles?: Partial<Record<SemanticName, CSSProperties>>
  itemRender?: ItemRender
}

/** The handlers of all items. */
export interface OptionHandlers {
  onChange: (e: ChangeEvent, value: SegmentedRawOption) => void
  onFocus: (e: FocusEvent) => void
  onBlur: (e: FocusEvent) => void
  onKeyDown: (e: KeyboardEvent) => void
  onKeyUp: (e: KeyboardEvent) => void
  onMouseDown: () => void
}

/**
 * `itemRender` gets the component as a node and may add props to it, so none of these
 * can have the name of an attribute or a listener.
 */
export interface InternalSegmentedOptionProps {
  prefixCls: string
  classNames?: Partial<Record<SemanticName, string>>
  styles?: Partial<Record<SemanticName, CSSProperties>>
  data: SegmentedLabeledOption
  inputName?: string
  inputDisabled?: boolean
  inputChecked: boolean
  handlers: OptionHandlers
  /** Its class and style as the node of an `itemRender`. */
  originClass?: any
  originStyle?: any
}

export interface MotionThumbInterface {
  containerRef: HTMLDivElement
  value: SegmentedValue
  getValueIndex: (value: SegmentedValue) => number
  prefixCls: string
  motionName: string
  onMotionStart: VoidFunction
  onMotionEnd: VoidFunction
  direction?: 'ltr' | 'rtl'
  vertical?: boolean
}
