import type {
  CellRender,
  DisabledDate,
  InternalMode,
  OnPanelChange,
  PanelMode,
  PickerMode,
  RangeTimeProps,
  SharedPickerProps,
  SharedTimeProps,
  ValueDate,
} from '../../interface'
import type { PickerHackContextProps } from '../../PickerPanel/context'
import type { PickerPanelProps } from '../../PickerPanel/interface'

// ========================== Popup ===========================
export type PopupShowTimeConfig<DateType extends object = any> = Omit<
  RangeTimeProps<DateType>,
  'defaultValue' | 'defaultOpenValue' | 'disabledTime'
>
& Pick<SharedTimeProps<DateType>, 'disabledTime'>

/**
 * What the popup shows. It is one object for the whole life of a picker, whose values are read
 * where they are needed: the pickers do not render their popup, and hovering a cell only
 * renders the panels.
 */
export interface PopupState<DateType extends object = any, PresetValue = any> extends
  Pick<
    PickerPanelProps<DateType>,
    | 'components'
    | 'defaultValue'
    | 'direction'
    | 'generateConfig'
    | 'locale'
    | 'maxDate'
    | 'minDate'
    | 'multiple'
    | 'nextIcon'
    | 'onHover'
    | 'prefixCls'
    | 'prevIcon'
    | 'showWeek'
    | 'superNextIcon'
    | 'superPrevIcon'
    | 'tabindex'
  > {
  /** Render functions may read what is not reactive, so the Virtual DOM calls them again on every opening */
  open: boolean
  range?: boolean

  // Container
  /** Lets the owning Picker tell whether focus is still inside the popup. */
  onContainer: (element: HTMLDivElement | undefined) => void
  onFocus: (event: FocusEvent) => void
  onBlur: (event: FocusEvent) => void
  panelRender?: SharedPickerProps['panelRender']
  activeInfo?: [activeInputLeft: number, activeInputRight: number, selectorWidth: number]

  // Panel
  picker: PickerMode
  mode: PanelMode
  internalMode: InternalMode
  onPanelChange: OnPanelChange<DateType>
  /** Shows the panel of `pickerValue` and the next one */
  multiplePanel?: boolean
  disabledDate: DisabledDate<DateType>
  showTime?: PopupShowTimeConfig<DateType> | null
  value?: DateType | DateType[] | null
  onSelect: (date: DateType) => void
  pickerValue: DateType
  onPickerValueChange: (date: DateType) => void
  hoverValue?: DateType[] | null
  hoverRangeValue?: [start: DateType, end: DateType] | null
  cellRender: CellRender<DateType>

  // Preset
  presets: ValueDate<PresetValue>[]
  onPresetHover: (presetValue: PresetValue | null) => void
  onPresetSubmit: (presetValue: PresetValue) => void

  // Footer
  renderExtraFooter?: SharedPickerProps['renderExtraFooter']
  showNow: boolean
  onNow: (now: DateType) => void
  defaultOpenValue?: DateType
  needConfirm: boolean
  isInvalid: (date: DateType) => boolean
  onOk: VoidFunction
  onSubmit: (date?: DateType) => void
}

export interface PopupProps {
  state: PopupState
}

export interface PopupPanelProps extends PopupProps {
  value?: any
}

export interface PickerPanelProviderProps extends PickerHackContextProps, PopupPanelProps {
  pickerValue: any
  onPickerValueChange: (date: any) => void
}

export interface FooterProps extends PopupProps {
  /** From Footer component used only. Check if can OK button click */
  invalid?: boolean
  onSubmit: VoidFunction
}

export interface PresetPanelProps<ValueType extends object = any> {
  prefixCls: string | undefined
  presets: ValueDate<ValueType>[]
  onClick: (value: ValueType) => void
  onHover: (value: ValueType | null) => void
}
