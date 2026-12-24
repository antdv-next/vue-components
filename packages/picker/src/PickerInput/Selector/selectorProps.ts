/** Set for the selector one by one, or only read by the panel and the trigger */
const SELECTOR_OMIT_PROPS = new Set<string>([
  // Semantic styles come from the picker context
  'classNames',
  'styles',
  'rootClassName',
  // Panel
  'cellRender',
  'components',
  'dateRender',
  'defaultOpen',
  'defaultOpenValue',
  'defaultPickerValue',
  'defaultValue',
  'disabledDate',
  'maxDate',
  'minDate',
  'mode',
  'monthCellRender',
  'needConfirm',
  'nextIcon',
  'onCalendarChange',
  'onOk',
  'onPanelChange',
  'onPickerValueChange',
  'order',
  'panelRender',
  'pickerValue',
  'presets',
  'previewValue',
  'prevIcon',
  'renderExtraFooter',
  'showNow',
  'showTime',
  'showToday',
  'showWeek',
  'superNextIcon',
  'superPrevIcon',
  'valueFormat',
  // Trigger
  'builtinPlacements',
  'getPopupContainer',
  'placement',
  'popupAlign',
  'transitionName',
])

export function getSelectorProps(props: Record<string, any>, omitKeys?: readonly string[]) {
  const selectorProps: Record<string, any> = {}
  for (const key in props) {
    if (props[key] !== undefined && !SELECTOR_OMIT_PROPS.has(key) && !omitKeys?.includes(key)) {
      selectorProps[key] = props[key]
    }
  }
  return selectorProps
}
