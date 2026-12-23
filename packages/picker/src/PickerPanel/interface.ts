import type { VueNode } from '@v-c/util/dist/type'
import type { CSSProperties } from 'vue'
import type {
  CellRender,
  Components,
  DisabledDate,
  Locale,
  OnPanelChange,
  PanelMode,
  PanelSemanticName,
  PickerMode,
  SharedPanelProps,
  SharedTimeProps,
} from '../interface'

export interface PickerPanelRef {
  nativeElement: HTMLDivElement
}

export interface BasePickerPanelProps<DateType extends object = any>
  extends Pick<
    SharedPanelProps<DateType>,
    // MISC
    | 'locale'
    | 'generateConfig'

      // Disabled
    | 'disabledDate'
    | 'minDate'
    | 'maxDate'

      // Icon
    | 'prevIcon'
    | 'nextIcon'
    | 'superPrevIcon'
    | 'superNextIcon'
  >,
  // Panel values may be null or multiple; the time default only accepts one date.
  Omit<SharedTimeProps<DateType>, 'defaultValue'> {
  tabindex?: number | string

  // Style
  prefixCls?: string

  direction?: 'ltr' | 'rtl'

  // Value
  onSelect?: (date: DateType) => void

  // Panel control
  defaultPickerValue?: DateType | null
  pickerValue?: DateType | null
  onPickerValueChange?: (date: DateType) => void

  // Mode
  mode?: PanelMode
  /**
   * Compatible with origin API.
   * Not mean the PickerPanel `onChange` event.
   */
  onPanelChange?: OnPanelChange<DateType>
  picker?: PickerMode

  // Time
  showTime?: true | SharedTimeProps<DateType>

  // Week
  /**
   * Only worked in `date` mode. Show the current week
   */
  showWeek?: boolean

  // Cell
  cellRender?: CellRender<DateType>

  /** @deprecated use cellRender instead of dateRender */
  dateRender?: (currentDate: DateType, today: DateType) => VueNode
  /** @deprecated use cellRender instead of monthCellRender */
  monthCellRender?: (currentDate: DateType, locale: Locale) => VueNode

  // Hover
  /** @private Used for Picker passing */
  hoverValue?: DateType[]
  /** @private Used for Picker passing */
  hoverRangeValue?: [start: DateType, end: DateType]
  /** @private Used for Picker passing */
  onHover?: (date: DateType) => void

  // Components
  components?: Components

  /** @private This is internal usage. Do not use in your production env */
  hideHeader?: boolean
}

export interface SinglePickerPanelProps<DateType extends object = any>
  extends BasePickerPanelProps<DateType> {
  multiple?: false

  defaultValue?: DateType
  value?: DateType | null
  onChange?: (date: DateType) => void
}

export type PickerPanelProps<DateType extends object = any> = BasePickerPanelProps<DateType> & {
  /** multiple selection. Not support time or datetime picker */
  multiple?: boolean

  defaultValue?: DateType | DateType[] | null
  value?: DateType | DateType[] | null
  onChange?: (date: DateType | DateType[]) => void
  styles?: Partial<Record<PanelSemanticName, CSSProperties>>
  classNames?: Partial<Record<PanelSemanticName, string>>
}

export interface DatePanelProps<DateType extends object = any> extends SharedPanelProps<DateType> {
  panelName?: PanelMode
  rowClassName?: (date: DateType) => string
  mode?: PanelMode
  cellSelection?: boolean
}

export interface PanelHeaderProps<DateType extends object = any> {
  offset?: (distance: number, date: DateType) => DateType
  superOffset?: (distance: number, date: DateType) => DateType
  onChange?: (date: DateType) => void
  getStart?: (date: DateType) => DateType
  getEnd?: (date: DateType) => DateType
}

export interface PanelHeaderCell {
  text: any
  /** Only for screen readers */
  hidden?: boolean
}

export interface PanelBodyProps<DateType = any> {
  rowNum: number
  colNum: number
  baseDate: DateType
  titleFormat?: string
  getCellDate: (date: DateType, offset: number) => DateType
  getCellText: (date: DateType) => any
  getCellClassName: (date: DateType) => Record<string, any>
  disabledDate?: DisabledDate<DateType>
  headerCells?: PanelHeaderCell[]
  /** The text of a cell before the first one of each row, i.e. the week number */
  prefixColumn?: (date: DateType) => any
  rowClassName?: (date: DateType) => string
  cellSelection?: boolean
}

export interface PanelCell<DateType = any> {
  key: string | number
  date: DateType
  disabled: boolean | undefined
  title?: string
  /** It is the one of `prefixColumn` */
  prefix?: boolean
}

export interface Unit<ValueType = number | string> {
  label: any
  value: ValueType
  disabled?: boolean
}

export type TimeUnitType = 'hour' | 'minute' | 'second' | 'millisecond' | 'meridiem'

export interface TimeColumnProps {
  units: Unit[]
  value?: number | string
  optionalValue?: number | string
  type: TimeUnitType
  onChange: (value: number | string) => void
  onHover: (value: number | string) => void
  onDblClick?: VoidFunction
  changeOnScroll?: boolean
}
