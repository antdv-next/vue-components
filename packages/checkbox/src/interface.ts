export interface InputHTMLAttributesType {
  checked?: boolean
  defaultChecked?: boolean
  disabled?: boolean
  type?: string
  title?: string
  onChange?: (e: Event) => void
  value?: any
}

export interface CheckboxChangeEvent {
  target: CheckboxChangeEventTarget
  stopPropagation: () => void
  preventDefault: () => void
  nativeEvent: any
}

export interface CheckboxChangeEventTarget extends CheckboxProps {
  checked: boolean
}

export interface CheckBoxInstance {
  focus: () => void
  blur: () => void
  input: HTMLInputElement | null
  nativeElement: HTMLSpanElement | null
}

export interface CheckboxProps extends Omit<InputHTMLAttributesType, 'onChange'> {
  'prefixCls'?: string
  'onChange'?: (e: CheckboxChangeEvent) => void
  'onUpdate:checked'?: (value: boolean) => void
  'autoFocus'?: boolean
  'id'?: string
  'name'?: string
  'readOnly'?: boolean
  'required'?: boolean
  'tabIndex'?: number
  'onFocus'?: (e: FocusEvent) => void
  'onBlur'?: (e: FocusEvent) => void
}
