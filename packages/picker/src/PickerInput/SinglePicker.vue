<script setup lang="ts">
import type { Ref } from 'vue'
import type { BaseInfo, PanelMode, PickerRef } from '../interface'
import type { PickerContextProps } from './context'
import type { RangeValueChangeSource } from './hooks/useRangeValueChange'
import type { PickerProps } from './interface'
import type { PopupState } from './Popup/interface'
import type { SingleSelectorProps } from './Selector/interface'
import { clsx } from '@v-c/util'
import { computed, proxyRefs, ref, shallowRef, toRef, watch } from 'vue'
import useSemantic from '../hooks/useSemantic'
import useToggleDates from '../hooks/useToggleDates'
import PickerTrigger from '../PickerTrigger/index.vue'
import { callHandlers, toArray } from '../utils/miscUtil'
import { formatValue as formatByValueFormat, formatValues as formatValuesByValueFormat } from '../utils/valueUtil'
import { providePickerContext } from './context'
import useCellRender from './hooks/useCellRender'
import useFieldsInvalidate from './hooks/useFieldsInvalidate'
import useFilledProps from './hooks/useFilledProps'
import useFocusEvents, { isTargetInContainers } from './hooks/useFocusEvents'
import useOpen from './hooks/useOpen'
import usePresets from './hooks/usePresets'
import useRangePickerValue from './hooks/useRangePickerValue'
import useRangeValue, { useInnerValue } from './hooks/useRangeValue'
import useRangeValueChange from './hooks/useRangeValueChange'
import useShowNow from './hooks/useShowNow'
import Popup from './Popup/index.vue'
import SingleSelector from './Selector/SingleSelector/index.vue'

// TODO: isInvalidateDate with showTime.disabledTime should not provide `range` prop

defineOptions({ name: 'SinglePicker', inheritAttrs: false })

const props = withDefaults(defineProps<PickerProps>(), {
  'use12Hours': undefined,
  'multiple': undefined,
  'disabled': undefined,
  'showTime': undefined,
  'showWeek': undefined,
  'prefix': undefined,
  'suffix': undefined,
  'suffixIcon': undefined,
  'allowClear': undefined,
  'clearIcon': undefined,
  'inputReadOnly': undefined,
  'required': undefined,
  'order': undefined,
  'defaultOpen': undefined,
  'open': undefined,
  'needConfirm': undefined,
  'changeOnBlur': undefined,
  'preserveInvalidOnBlur': undefined,
  'previewValue': undefined,
  'showNow': undefined,
  'showToday': undefined,
  'class': undefined,
  'contenteditable': undefined,
  'draggable': undefined,
  'hidden': undefined,
  'inert': undefined,
  'spellcheck': undefined,
  'itemscope': undefined,
  'aria-atomic': undefined,
  'aria-busy': undefined,
  'aria-checked': undefined,
  'aria-current': undefined,
  'aria-disabled': undefined,
  'aria-expanded': undefined,
  'aria-grabbed': undefined,
  'aria-haspopup': undefined,
  'aria-hidden': undefined,
  'aria-invalid': undefined,
  'aria-modal': undefined,
  'aria-multiline': undefined,
  'aria-multiselectable': undefined,
  'aria-pressed': undefined,
  'aria-readonly': undefined,
  'aria-required': undefined,
  'aria-selected': undefined,
  'prevIcon': undefined,
  'nextIcon': undefined,
  'superPrevIcon': undefined,
  'superNextIcon': undefined,
  'showHour': undefined,
  'showMinute': undefined,
  'showSecond': undefined,
  'showMillisecond': undefined,
  'hideDisabledOptions': undefined,
  'changeOnScroll': undefined,
})

// ========================= Prop =========================
const [
  {
    prefixCls,
    locale,
    picker,
    styles,
    classNames,
    previewValue,
    order,
    components,
    suffix,
    clearConfig,
    showTime,
    value,
    defaultValue,
    pickerValue,
    defaultPickerValue,
    needConfirm,
    inputReadOnly,
    disabledDate,
  },
  internalPicker,
  complexPicker,
  formatList,
  maskFormat,
  isInvalidateDate,
] = useFilledProps<PickerProps, any>(props)

const generateConfig = toRef(() => props.generateConfig)
const multiple = toRef(() => props.multiple)

// ========================= Refs =========================
const selectorRef = shallowRef<PickerRef>()
defineExpose({
  nativeElement: computed(() => selectorRef.value?.nativeElement),
  focus: (options?: FocusOptions) => {
    selectorRef.value?.focus(options)
  },
  blur: () => {
    selectorRef.value?.blur()
  },
})

// ========================= Util =========================
function pickerParam<T>(values: T | T[]) {
  if (values === null) {
    return null
  }

  return multiple.value ? values : (values as T[])[0]
}

function toValueByFormat(values: any[] | null) {
  const parsed = pickerParam(values as any)
  const config = {
    generateConfig: generateConfig.value,
    locale: locale.value,
    valueFormat: props.valueFormat,
  }

  if (Array.isArray(parsed)) {
    return formatValuesByValueFormat(parsed, config)
  }

  return formatByValueFormat(parsed, config)
}

const toggleDates = useToggleDates(generateConfig, locale, internalPicker)

// ======================= Semantic =======================
const semanticCtx = useSemantic(classNames, styles)

// ========================= Open =========================
const [mergedOpen, triggerOpen] = useOpen(
  toRef(() => props.open),
  toRef(() => props.defaultOpen),
  computed(() => [props.disabled]),
  (open) => {
    props.onOpenChange?.(open)
  },
)

// ======================= Calendar =======================
function onInternalCalendarChange(
  dates: any[],
  dateStrings: string[],
  info: BaseInfo,
) {
  if (props.onCalendarChange) {
    const filteredInfo = {
      ...info,
    }
    delete filteredInfo.range
    props.onCalendarChange(
      toValueByFormat(dates),
      pickerParam(dateStrings)!,
      filteredInfo,
    )
  }
}

function onInternalOk(dates: any[]) {
  props.onOk?.(toValueByFormat(dates))
}

// ======================== Values ========================
const [
  mergedValue,
  setInnerValue,
  getCalendarValue,
  triggerCalendarChange,
  triggerOk,
] = useInnerValue<any[], any>(
  generateConfig,
  locale,
  formatList,
  ref(false), // rangeValue
  order,
  defaultValue as Ref<any[] | undefined>,
  value as Ref<any[] | undefined>,
  onInternalCalendarChange,
  onInternalOk,
)

const calendarValue = getCalendarValue

// ======================== Focus =========================
const popupRef = shallowRef<HTMLDivElement>()

function isInternalPickerElement(element: EventTarget | null) {
  return isTargetInContainers(element, [selectorRef.value?.nativeElement, popupRef.value])
}

const [focused, onFieldFocus, onFieldBlur, onClearBlur] = useFocusEvents(
  isInternalPickerElement,
  (_index, event) => {
    props.onFocus?.(event, {})
  },
  (_index, event) => {
    props.onBlur?.(event, {})
  },
  () => {
    triggerOpen(false)
  },
)

// ========================= Mode =========================
const mergedMode = shallowRef<PanelMode>(picker.value)
watch(picker, () => {
  mergedMode.value = picker.value
})
function setMode(val: PanelMode) {
  mergedMode.value = val
}

/** Extends from `mergedMode` to patch `datetime` mode */
const internalMode = toRef(() =>
  mergedMode.value === 'date' && showTime.value
    ? 'datetime'
    : mergedMode.value,
)

// ======================= Show Now =======================
const mergedShowNow = useShowNow(
  picker as any,
  mergedMode,
  toRef(() => props.showNow),
  toRef(() => props.showToday),
)

// ======================== Value =========================
function onInternalChange(dates: any[] | null, dateStrings: string[] | null) {
  props.onChange?.(toValueByFormat(dates), pickerParam(dateStrings as any)!)
}

const rangeValueInfo = computed(() => ({
  generateConfig: props.generateConfig,
  locale: locale.value,
  picker: picker.value,
  order: order.value,
  onChange: onInternalChange,
}))
const [
  ,
  /** Trigger `onChange` directly without check `disabledDate` */
  triggerSubmitChange,
  /** Reset uncommitted values */
  resetValue,
] = useRangeValue(
  rangeValueInfo as any,
  mergedValue,
  setInnerValue,
  () => getCalendarValue.value,
  triggerCalendarChange,
  computed(() => []), // disabled
  formatList,
  isInvalidateDate,
)

// Treat the complete SinglePicker value list as one field value. This keeps
// multiple dates inside field `0` instead of exposing them as extra fields.
// 将 SinglePicker 的整组值视为一个 field value；multiple 日期仍属于
// field `0` 内部，不会被当成额外的 field。
function getFieldCalendarValue() {
  const values = getCalendarValue.value
  return [values.length ? values : null]
}

function triggerFieldCalendarChange(_index: number, nextValues: any[]) {
  triggerCalendarChange(nextValues)
}

function flushFieldSubmit(_index: number, needTriggerChange: boolean) {
  if (!needTriggerChange) {
    return true
  }

  const passed = triggerSubmitChange(getCalendarValue.value)
  triggerOpen(false, { force: true })

  return passed
}

function resetFieldValue() {
  resetValue()
}

const [, activeIndex, , , triggerSingleValueChange, resetSingleValueChange]
  = useRangeValueChange<any[]>(
    ref(1),
    needConfirm as any,
    ref([false]),
    getFieldCalendarValue,
    triggerFieldCalendarChange,
    flushFieldSubmit,
    resetFieldValue,
  )

// Finalize the current interaction only after the popup is actually closed.
// 仅在 popup 实际关闭后，统一收口当前交互。
watch(mergedOpen, (open) => {
  if (!open) {
    triggerSingleValueChange(0, 'popupClose')
  }
})

// ======================= Validate =======================
const [submitInvalidates, onSelectorInvalid] = useFieldsInvalidate(
  calendarValue,
  isInvalidateDate,
)

const submitInvalidate = toRef(() =>
  submitInvalidates.value.some(invalidated => invalidated),
)

// ===================== Picker Value =====================
// Proxy to single pickerValue
function onInternalPickerValueChange(
  dates: any[],
  info: BaseInfo & {
    source: 'reset' | 'panel'
    mode: [PanelMode, PanelMode]
  },
) {
  if (props.onPickerValueChange) {
    const cleanInfo = { ...info, mode: info.mode[0] }
    delete cleanInfo.range
    props.onPickerValueChange(dates[0], cleanInfo)
  }
}

const [currentPickerValue, setCurrentPickerValue] = useRangePickerValue(
  generateConfig,
  locale,
  calendarValue,
  computed(() => [mergedMode.value]),
  mergedOpen,
  ref(false), // preserveOnFieldChange — SinglePicker has a single field
  activeIndex,
  internalPicker,
  ref(false), // multiplePanel,
  defaultPickerValue,
  pickerValue,
  computed(() => toArray(showTime.value?.defaultOpenValue)),
  onInternalPickerValueChange as any,
  toRef(() => props.minDate),
  toRef(() => props.maxDate),
)

// >>> Mode need wait for `pickerValue`
// useEvent in React
function triggerModeChange(
  nextPickerValue: any,
  nextMode: PanelMode,
  triggerEvent?: boolean,
) {
  setMode(nextMode)
  // Compatible with `onPanelChange`
  if (props.onPanelChange && triggerEvent !== false) {
    const lastPickerValue
      = nextPickerValue || calendarValue.value[calendarValue.value.length - 1]
    props.onPanelChange(lastPickerValue, nextMode)
  }
}

// ======================== Submit ========================
/**
 * Submit the complete value list stored in SinglePicker field `0`.
 * 提交 SinglePicker field `0` 内保存的整组值。
 */
function triggerConfirm(source: RangeValueChangeSource = 'confirm') {
  triggerSingleValueChange(0, source)
  resetSingleValueChange()
}

// ======================== Click =========================
function onSelectorClick(event: MouseEvent) {
  if (
    !props.disabled
    && !selectorRef.value?.nativeElement?.contains(document.activeElement)
  ) {
    // Click to focus the enabled input
    selectorRef.value?.focus()
  }

  triggerOpen(true)

  callHandlers(props.onClick, event as PointerEvent)
}

function onSelectorClear() {
  triggerSubmitChange(null as any)
  triggerOpen(false, { force: true })
  props.onClear?.()
}

// ======================== Hover =========================
const hoverSource = shallowRef<'cell' | 'preset' | null>(null)
const internalHoverValue = ref<any>(null)

const hoverValues = computed(() => {
  const values = [internalHoverValue.value, ...calendarValue.value].filter(
    date => date,
  )
  return multiple.value ? values : values.slice(0, 1)
})

// Selector values is different with RangePicker
// which can not use `hoverValue` directly
const selectorValues = computed(() => {
  if (!multiple.value && internalHoverValue.value) {
    return [internalHoverValue.value]
  }
  return calendarValue.value.filter(date => date)
})

// Clean up `internalHoverValues` when closed
watch(mergedOpen, () => {
  if (!mergedOpen.value) {
    internalHoverValue.value = null
  }
})

function onSetHover(date: any | null, source: 'cell' | 'preset') {
  if (previewValue.value !== 'hover') {
    return
  }

  internalHoverValue.value = date
  hoverSource.value = source
}

// ========================================================
// ==                       Panels                       ==
// ========================================================
// ======================= Presets ========================
const presetList = usePresets(toRef(() => props.presets))

function onPresetHover(nextValue: any | null) {
  onSetHover(nextValue, 'preset')
}

// TODO: handle this
function onPresetSubmit(nextValue: any) {
  const nextCalendarValues = multiple.value
    ? toggleDates(getCalendarValue.value, nextValue)
    : [nextValue]
  const passed = triggerSubmitChange(nextCalendarValues)

  if (passed && !multiple.value) {
    triggerOpen(false, { force: true })
  }
}

function onNow(now: any) {
  onPresetSubmit(now)
}

// ======================== Panel =========================
function onPanelHover(date: any | null) {
  onSetHover(date, 'cell')
}

// >>> Focus
function onPanelFocus(event: FocusEvent) {
  triggerOpen(true)
  onFieldFocus(0, 'panel', event)
}

// >>> Calendar
function onPanelSelect(date: any) {
  // Not change values if multiple and current panel is to match with picker
  if (multiple.value && internalMode.value !== picker.value) {
    return
  }

  const nextValues = multiple.value
    ? toggleDates(getCalendarValue.value, date)
    : [date]

  const panelFinished
    = !complexPicker.value && internalPicker.value === internalMode.value

  triggerSingleValueChange(
    0,
    panelFinished ? 'panel-final' : 'panel-intermediate',
    nextValues,
  )
}

// >>> Close
function onPopupClose() {
  // Close popup
  triggerOpen(false)
}

// >>> cellRender
const onInternalCellRender = useCellRender(
  toRef(() => props.cellRender),
  toRef(() => props.dateRender),
  toRef(() => props.monthCellRender),
)

// ========================================================
// ==                      Selector                      ==
// ========================================================

// ======================== Change ========================
function onSelectorChange(date: any[], source: 'input' | 'remove' = 'input') {
  triggerSingleValueChange(0, source, date)
}

function onSelectorInputChange() {
  triggerSingleValueChange(0, 'input')
}

// ======================= Selector =======================
function onSelectorFocus(event: FocusEvent) {
  triggerSingleValueChange(0, 'field-switch')

  triggerOpen(true, {
    inherit: true,
  })

  onFieldFocus(0, 'input', event)
}

function onSelectorBlur(event: FocusEvent) {
  onFieldBlur(0, 'input', event)
}

function onSelectorKeyDown(event: KeyboardEvent, preventDefault: VoidFunction) {
  if (event.key === 'Tab') {
    triggerConfirm('keyboard-submit-weak')
  }
  else if (event.key === 'Escape') {
    triggerSingleValueChange(0, 'esc')
    triggerOpen(false)
  }

  props.onKeyDown?.(event, preventDefault)
}

// ======================= Context ========================
const context = computed<PickerContextProps>(() => {
  const [mergedClassNames, mergedStyles] = semanticCtx.value
  return {
    prefixCls: prefixCls.value,
    locale: locale.value,
    generateConfig: generateConfig.value,
    button: components.value.button,
    nowButton: components.value.nowButton,
    okButton: components.value.okButton,
    input: components.value.input,
    classNames: mergedClassNames,
    styles: mergedStyles,
  }
})

providePickerContext(context)

// ======================== Effect ========================
// >>> Mode
// Reset for every active
watch(
  [mergedOpen, activeIndex, picker],
  () => {
    if (mergedOpen.value && activeIndex.value !== undefined) {
      // Legacy compatible. This effect update should not trigger `onPanelChange`
      triggerModeChange(null, picker.value, false)
    }
  },
  { flush: 'post' },
)

// ======================== States ========================
const selectorState: SingleSelectorProps = proxyRefs({
  picker,
  internalPicker,
  generateConfig,
  locale,
  direction: toRef(() => props.direction),
  multiple,
  // Style
  class: toRef(() => clsx(props.className, props.rootClassName, semanticCtx.value[0].root)),
  style: computed(() => ({ ...semanticCtx.value[1].root, ...props.style })),
  // Input
  id: toRef(() => props.id),
  name: toRef(() => props.name),
  role: toRef(() => props.role),
  tabindex: toRef(() => props.tabindex),
  required: toRef(() => props.required),
  autoComplete: toRef(() => props.autoComplete),
  placeholder: toRef(() => props.placeholder),
  // Icon
  prefix: toRef(() => props.prefix),
  suffix,
  clearConfig,
  // Tags
  removeIcon: toRef(() => props.removeIcon),
  maxTagCount: toRef(() => props.maxTagCount),
  tagRender: toRef(() => props.tagRender),
  // Active
  activeHelp: toRef(() => !!internalHoverValue.value),
  allHelp: toRef(() => !!internalHoverValue.value && hoverSource.value === 'preset'),
  focused,
  onFocus: onSelectorFocus,
  onBlur: onSelectorBlur,
  onKeyDown: onSelectorKeyDown,
  onSubmit: () => triggerConfirm('keyboard-submit'),
  value: selectorValues,
  onChange: onSelectorChange,
  onInputChange: onSelectorInputChange,
  onMousedown: toRef(() => props.onMousedown),
  onMouseenter: toRef(() => props.onMouseenter),
  onMouseleave: toRef(() => props.onMouseleave),
  // Format
  format: formatList,
  maskFormat,
  preserveInvalidOnBlur: toRef(() => props.preserveInvalidOnBlur),
  inputReadOnly,
  // Disabled
  disabled: toRef(() => props.disabled),
  // Open
  open: mergedOpen,
  onOpenChange: triggerOpen,
  // Click
  onClick: onSelectorClick,
  onClear: onSelectorClear,
  onClearBlur: (event: FocusEvent) => onClearBlur(0, event),
  // Invalid
  invalid: submitInvalidate,
  onInvalid: (invalid: boolean) => {
    // Only `single` mode support type date.
    // `multiple` mode can not typing.
    onSelectorInvalid(invalid, 0)
  },
})

const popupState: PopupState = proxyRefs({
  open: mergedOpen,
  prefixCls,
  tabindex: toRef(() => props.tabindex),
  generateConfig,
  locale,
  direction: toRef(() => props.direction),
  multiple,
  components,
  // Container
  onContainer: (element: HTMLDivElement | undefined) => {
    popupRef.value = element
  },
  onFocus: onPanelFocus,
  onBlur: (event: FocusEvent) => onFieldBlur(0, 'panel', event),
  panelRender: toRef(() => props.panelRender),
  // Panel
  picker,
  mode: mergedMode,
  internalMode,
  onPanelChange: triggerModeChange,
  showTime,
  showWeek: toRef(() => props.showWeek),
  disabledDate,
  minDate: toRef(() => props.minDate),
  maxDate: toRef(() => props.maxDate),
  defaultValue,
  value: calendarValue,
  onSelect: onPanelSelect,
  pickerValue: currentPickerValue,
  onPickerValueChange: (date: any) => setCurrentPickerValue(date),
  hoverValue: hoverValues,
  onHover: onPanelHover,
  cellRender: onInternalCellRender,
  // Icon
  prevIcon: toRef(() => props.prevIcon),
  nextIcon: toRef(() => props.nextIcon),
  superPrevIcon: toRef(() => props.superPrevIcon),
  superNextIcon: toRef(() => props.superNextIcon),
  // Preset
  presets: presetList,
  onPresetHover,
  onPresetSubmit,
  // Footer
  renderExtraFooter: toRef(() => props.renderExtraFooter),
  showNow: mergedShowNow,
  onNow,
  defaultOpenValue: toRef(() => showTime.value?.defaultOpenValue),
  needConfirm,
  isInvalid: isInvalidateDate,
  onOk: triggerOk,
  onSubmit: () => triggerConfirm('confirm'),
})
</script>

<template>
  <PickerTrigger
    :transition-name="transitionName"
    :get-popup-container="getPopupContainer"
    :popup-align="popupAlign"
    :placement="placement"
    :builtin-placements="builtinPlacements"
    :direction="direction"
    :popup-style="context.styles.popup?.root"
    :popup-class-name="clsx(rootClassName, context.classNames.popup?.root)"
    :visible="mergedOpen"
    :on-close="onPopupClose"
  >
    <template #default="{ onRoot, onClick: onTriggerClick }">
      <SingleSelector ref="selectorRef" :state="selectorState" :on-root="onRoot" :on-trigger-click="onTriggerClick" />
    </template>
    <template #popup>
      <Popup :state="popupState" />
    </template>
  </PickerTrigger>
</template>
