<script setup lang="ts">
import type { ComputedRef, Ref } from 'vue'
import type { BaseInfo, InternalMode, OpenConfig, PanelMode, RangeTimeProps } from '../interface'
import type { PickerContextProps } from './context'
import type { RangeValueChangeSource } from './hooks/useRangeValueChange'
import type { RangePickerProps, RangeValueType } from './interface'
import type { PopupShowTimeConfig, PopupState } from './Popup/interface'
import type { RangeSelectorProps, RangeSelectorRef } from './Selector/interface'
import { clsx, warning } from '@v-c/util'
import { computed, nextTick, proxyRefs, ref, shallowRef, toRef, watch } from 'vue'
import useSemantic from '../hooks/useSemantic'
import PickerTrigger from '../PickerTrigger/index.vue'
import { isSameTimestamp } from '../utils/dateUtil'
import { callHandlers, fillIndex, getFromDate, toArray } from '../utils/miscUtil'
import { formatValues as formatValuesByValueFormat } from '../utils/valueUtil'
import { providePickerContext } from './context'
import useCellRender from './hooks/useCellRender'
import useFieldsInvalidate from './hooks/useFieldsInvalidate'
import useFilledProps from './hooks/useFilledProps'
import useFocusEvents, { isTargetInContainers } from './hooks/useFocusEvents'
import useFocusLock from './hooks/useFocusLock'
import useOpen from './hooks/useOpen'
import usePresets from './hooks/usePresets'
import useRangeDisabledDate from './hooks/useRangeDisabledDate'
import useRangePickerValue from './hooks/useRangePickerValue'
import useRangeValue, { useInnerValue } from './hooks/useRangeValue'
import useRangeValueChange from './hooks/useRangeValueChange'
import useShowNow from './hooks/useShowNow'
import Popup from './Popup/index.vue'
import RangeSelector from './Selector/RangeSelector.vue'

defineOptions({ name: 'RangePicker', inheritAttrs: false })

const props = withDefaults(defineProps<RangePickerProps>(), {
  'separator': undefined,
  'disabled': undefined,
  'allowEmpty': undefined,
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
  'use12Hours': undefined,
  'hideDisabledOptions': undefined,
  'changeOnScroll': undefined,
})

function separateConfig<T>(config: T | [T, T] | null | undefined, defaultConfig: T): [T, T] {
  const singleConfig = config ?? defaultConfig

  if (Array.isArray(singleConfig)) {
    return singleConfig as [T, T]
  }

  return [singleConfig, singleConfig]
}

function getActiveRange(activeIndex: number) {
  return activeIndex === 1 ? 'end' : 'start'
}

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
] = useFilledProps<RangePickerProps, any>(props)

const generateConfig = toRef(() => props.generateConfig)
const disabled = computed(() => separateConfig(props.disabled, false))
const allowEmpty = computed(() => separateConfig(props.allowEmpty, false))

// ========================= Refs =========================
const selectorRef = shallowRef<RangeSelectorRef>()

defineExpose({
  nativeElement: computed(() => selectorRef.value?.nativeElement),
  focus: (options?: number | (FocusOptions & { index?: number })) => {
    selectorRef.value?.focus(options)
  },
  blur: () => {
    selectorRef.value?.blur()
  },
})

// ======================= Semantic =======================
const semantic = useSemantic(classNames, styles)

// ========================= Open =========================
const [mergedOpen, setMergeOpen] = useOpen(
  toRef(() => props.open),
  toRef(() => props.defaultOpen),
  disabled,
  (open) => {
    props.onOpenChange?.(open)
  },
)

function triggerOpen(nextOpen: boolean, config?: OpenConfig) {
  // No need to open if all disabled
  if (disabled.value.some(fieldDisabled => !fieldDisabled) || !nextOpen) {
    setMergeOpen(nextOpen, config)
  }
}

// ======================== Values ========================
function toValueByFormat(dates: any[]): any {
  return formatValuesByValueFormat(dates, {
    generateConfig: generateConfig.value,
    locale: locale.value,
    valueFormat: props.valueFormat,
  })
}

function onInternalCalendarChange(dates: any[], dateStrings: string[], info: BaseInfo) {
  props.onCalendarChange?.(toValueByFormat(dates), dateStrings as any, info)
}

function onInternalOk(dates: any[]) {
  props.onOk?.(toValueByFormat(dates))
}

const [mergedValue, setInnerValue, getCalendarValue, triggerCalendarChange, triggerOk]
  = useInnerValue<any[], any>(
    generateConfig,
    locale,
    formatList,
    ref(true), // rangeValue
    ref(false), // order
    defaultValue as Ref<any[] | undefined>,
    value as Ref<any[] | undefined>,
    onInternalCalendarChange,
    onInternalOk,
  )

const calendarValue = getCalendarValue as Ref<any> as Ref<RangeValueType<any>>

// ======================== Focus =========================
const popupRef = shallowRef<HTMLDivElement>()

function isInternalPickerElement(element: EventTarget | null) {
  return isTargetInContainers(element, [selectorRef.value?.nativeElement, popupRef.value])
}

const [focused, onFieldFocus, onFieldBlur, onClearBlur, focusedIndex] = useFocusEvents(
  isInternalPickerElement,
  (index, event) => {
    props.onFocus?.(event, {
      range: getActiveRange(index),
    })
  },
  (index, event) => {
    props.onBlur?.(event, {
      range: getActiveRange(index),
    })
  },
  () => {
    triggerOpen(false)
  },
)

// ======================== Value =========================
const [
  /** Trigger `onChange` by check `disabledDate` */
  flushSubmit,
  /** Trigger `onChange` directly without check `disabledDate` */
  triggerSubmitChange,
  /** Reset uncommitted values */
  resetValue,
] = useRangeValue<RangeValueType<any>, any>(
  computed(() => ({
    generateConfig: props.generateConfig,
    locale: locale.value,
    picker: picker.value,
    allowEmpty: allowEmpty.value,
    order: order.value,
    onChange: (dates: any, dateStrings: any) => {
      props.onChange?.(toValueByFormat(dates), dateStrings)
    },
  })),
  mergedValue as ComputedRef<any>,
  setInnerValue,
  () => getCalendarValue.value as any,
  triggerCalendarChange,
  disabled,
  formatList,
  isInvalidateDate,
)

function triggerFieldCalendarChange(index: number, date: any) {
  triggerCalendarChange(fillIndex(getCalendarValue.value as any, index, date) as any)
}

function flushFieldSubmit(index: number, needTriggerChange: boolean) {
  const passed = flushSubmit(index, needTriggerChange)

  if (needTriggerChange) {
    triggerOpen(false, { force: true })
  }

  return passed
}

const enabledFieldCount = toRef(
  () => disabled.value.filter(fieldDisabled => !fieldDisabled).length,
)

const [
  rangeValueIndex,
  activeIndex,
  forceFocus,
  triggeredFields,
  triggerRangeValueChange,
  resetRangeValueChange,
] = useRangeValueChange<any>(
  enabledFieldCount,
  needConfirm as any,
  allowEmpty as any,
  () => getCalendarValue.value as any,
  triggerFieldCalendarChange,
  flushFieldSubmit,
  resetValue,
)

useFocusLock(rangeValueIndex, forceFocus, focusedIndex, selectorRef, popupRef, triggerOpen)

// Finalize the current interaction only after the popup is actually closed.
// 仅在 popup 实际关闭后，统一收口当前交互。
watch(mergedOpen, (open) => {
  if (!open) {
    triggerRangeValueChange(rangeValueIndex.value ?? activeIndex.value, 'popupClose')
  }
})

// ======================= ShowTime =======================
/** Used for Popup panel */
const mergedShowTime = computed<
  PopupShowTimeConfig<any> & Pick<RangeTimeProps<any>, 'defaultOpenValue'>
>(() => {
  if (!showTime.value) {
    return null as any
  }

  const { disabledTime } = showTime.value as any

  const proxyDisabledTime = disabledTime
    ? (date: any) => {
        const range = getActiveRange(activeIndex.value)
        const fromDate = getFromDate(calendarValue.value, triggeredFields.value, activeIndex.value)
        return disabledTime(date, range, {
          from: fromDate,
        })
      }
    : undefined

  return { ...showTime.value, disabledTime: proxyDisabledTime }
})

// ========================= Mode =========================
const internalModes = shallowRef<[PanelMode, PanelMode]>([picker.value, picker.value] as any)
const modes = toRef(() => (props.mode ? props.mode : internalModes.value) as [PanelMode, PanelMode])
function setModes(val: [PanelMode, PanelMode]) {
  if (props.mode === undefined) {
    internalModes.value = val
  }
}

const mergedMode = toRef(() => modes.value[activeIndex.value] || picker.value)

/** Extends from `mergedMode` to patch `datetime` mode */
const internalMode = toRef((): InternalMode =>
  mergedMode.value === 'date' && mergedShowTime.value ? 'datetime' : mergedMode.value as any,
)

// ====================== PanelCount ======================
const multiplePanel = toRef(() => internalMode.value === picker.value && internalMode.value !== 'time')

// ======================= Show Now =======================
const mergedShowNow = useShowNow(picker as any, mergedMode as any, toRef(() => props.showNow), toRef(() => props.showToday), ref(true))

// ===================== DisabledDate =====================
const mergedDisabledDate = useRangeDisabledDate(
  calendarValue as any,
  disabled,
  activeIndex,
  triggeredFields,
  generateConfig,
  locale,
  toRef(() => disabledDate),
)

// ======================= Validate =======================
const [submitInvalidates, onSelectorInvalid] = useFieldsInvalidate(
  calendarValue,
  isInvalidateDate,
  allowEmpty,
)

// ===================== Picker Value =====================
const [currentPickerValue, setCurrentPickerValue] = useRangePickerValue(
  generateConfig,
  locale,
  calendarValue,
  modes as any,
  mergedOpen,
  focused,
  activeIndex,
  internalPicker,
  multiplePanel,
  defaultPickerValue,
  pickerValue,
  toRef(() => mergedShowTime.value?.defaultOpenValue as any),
  toRef(() => props.onPickerValueChange) as any,
  toRef(() => props.minDate),
  toRef(() => props.maxDate),
)

// >>> Mode need wait for `pickerValue`
function triggerModeChange(nextPickerValue: any, nextMode: PanelMode, triggerEvent?: boolean) {
  const clone = fillIndex(
    modes.value,
    activeIndex.value,
    nextMode,
  ) as [PanelMode, PanelMode]

  if (clone[0] !== modes.value[0] || clone[1] !== modes.value[1]) {
    setModes(clone)
  }

  // Compatible with `onPanelChange`
  if (props.onPanelChange && triggerEvent !== false) {
    const clonePickerValue = [...calendarValue.value] as RangeValueType<any>
    if (nextPickerValue) {
      clonePickerValue[activeIndex.value] = nextPickerValue
    }
    props.onPanelChange(clonePickerValue as any, clone)
  }
}

// ======================== Change ========================
function fillCalendarValue(date: any, index: number) {
  // Trigger change only when date changed
  return fillIndex(calendarValue.value, index, date) as RangeValueType<any>
}

// ======================== Submit ========================
/**
 * Trigger by confirm operation.
 * This function has already handle the `needConfirm` check logic.
 * - Selector: enter key
 * - Panel: OK button
 */
function triggerPartConfirm(date?: any, source: RangeValueChangeSource = 'confirm') {
  triggerRangeValueChange(activeIndex.value, source, date ?? undefined)
}

// ======================== Click =========================
function onSelectorClick(event: MouseEvent) {
  const rootNode = (event.target as HTMLElement).getRootNode()
  if (
    !selectorRef.value?.nativeElement?.contains(
      ((rootNode as Document | ShadowRoot).activeElement ?? document.activeElement) as Node,
    )
  ) {
    // Click to focus the enabled input
    const enabledIndex = disabled.value.findIndex(d => !d)
    if (enabledIndex >= 0) {
      selectorRef.value?.focus({ index: enabledIndex })
    }
  }

  // Delay to trigger `onPopupClose` after `triggerOpen`
  nextTick(() => {
    triggerOpen(true)

    callHandlers(props.onClick, event as PointerEvent)
  })
}

function onSelectorClear() {
  resetRangeValueChange()
  triggerSubmitChange(null as any)
  triggerOpen(false, { force: true })
  props.onClear?.()
}

// Escape discards the typed value here as well, like in the inputs.
// 与在输入框中一致，在清除按钮上按 Escape 同样放弃已输入的值。
function onClearKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    triggerRangeValueChange(activeIndex.value, 'esc')
    triggerOpen(false)
  }
}

// ======================== Hover =========================
const hoverSource = shallowRef<'cell' | 'preset' | null>(null)
const internalHoverValues = ref<RangeValueType<any> | null>(null)

const hoverValues = computed(() => {
  return internalHoverValues.value || calendarValue.value
})

// "Weak" hover only highlights the hovered cell instead of composing a range.
// Use it while choosing the first value so the pending selection remains selected.
const showWeakHover = computed(() =>
  // Preset hover always previews the whole range.
  hoverSource.value === 'cell'
  // Once the other field has a value, range hover takes precedence.
  && !calendarValue.value[(activeIndex.value + 1) % 2]
  // Only a changed active value needs weak hover.
  && !isSameTimestamp(
    generateConfig.value,
    calendarValue.value[activeIndex.value],
    mergedValue.value?.[activeIndex.value],
  ),
)
const activeHoverValue = toRef(() => internalHoverValues.value?.[activeIndex.value])

// Clean up `internalHoverValues` when closed
watch(mergedOpen, () => {
  if (!mergedOpen.value) {
    internalHoverValues.value = null
  }
})

// ========================================================
// ==                       Panels                       ==
// ========================================================
// Save the offset with active bar position
// const [activeOffset, setActiveOffset] = React.useState(0);
const activeInfo = shallowRef<
  [activeInputLeft: number, activeInputRight: number, selectorWidth: number]
>([0, 0, 0])

function onSetHover(date: RangeValueType<any> | null, source: 'cell' | 'preset') {
  if (previewValue.value !== 'hover') {
    return
  }
  internalHoverValues.value = date
  hoverSource.value = source
}

// ======================= Presets ========================
const presetList = usePresets(toRef(() => props.presets), toRef(() => props.ranges) as any)

function onPresetHover(nextValues: RangeValueType<any> | null) {
  onSetHover(nextValues, 'preset')
}

function onPresetSubmit(nextValues: RangeValueType<any>) {
  const passed = triggerSubmitChange(nextValues)

  if (passed) {
    // The preset ends the interaction. Closing the popup must not submit again.
    // 预设会结束本轮交互，随后关闭 popup 时不应再次提交。
    resetRangeValueChange()
    triggerOpen(false, { force: true })
  }
}

function onNow(now: any) {
  triggerPartConfirm(now)
}

// ======================== Panel =========================
function onPanelHover(date: any) {
  onSetHover(date ? fillCalendarValue(date, activeIndex.value) : null, 'cell')
}

// >>> Focus
function onPanelFocus(event: FocusEvent) {
  triggerOpen(true)
  onFieldFocus(activeIndex.value, 'panel', event)
}

// ========================================================
// ==                      Selector                      ==
// ========================================================

// ======================== Change ========================
function onSelectorChange(date: any, index: number) {
  triggerRangeValueChange(index, 'input', date)
}

function onSelectorInputChange() {
  triggerRangeValueChange(activeIndex.value, 'input')
}

function onSelectorBlur(event: FocusEvent, index?: number) {
  onFieldBlur(index!, 'input', event)
}

function onSelectorKeyDown(event: KeyboardEvent, preventDefault: VoidFunction) {
  if (event.key === 'Tab') {
    triggerPartConfirm(null, 'keyboard-submit-weak')
  }
  else if (event.key === 'Escape') {
    triggerRangeValueChange(activeIndex.value, 'esc')
    triggerOpen(false)
  }

  props.onKeyDown?.(event, preventDefault)
}

// >>> Calendar
function onPanelSelect(date: any) {
  const panelFinished
    = !complexPicker.value && internalPicker.value === internalMode.value

  triggerRangeValueChange(
    activeIndex.value,
    panelFinished ? 'panel-final' : 'panel-intermediate',
    date,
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
  toRef(() => getActiveRange(activeIndex.value)),
)

// >>> Value
const panelValue = toRef(() => calendarValue.value[activeIndex.value] || null)

// >>> invalid
function isPopupInvalidateDate(date: any) {
  return isInvalidateDate(date, {
    activeIndex: activeIndex.value,
  })
}

// ======================= Context ========================
const context = computed<PickerContextProps>(() => {
  const [mergedClassNames, mergedStyles] = semantic.value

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
watch([mergedOpen, activeIndex, picker], () => {
  if (mergedOpen.value && activeIndex.value !== undefined) {
    // Legacy compatible. This effect update should not trigger `onPanelChange`
    triggerModeChange(null, picker.value as any, false)
  }
}, { flush: 'post' })

// ======================= Selector =======================
function onSelectorFocus(event: FocusEvent, index?: number) {
  triggerRangeValueChange(index!, 'field-switch')

  triggerOpen(true, {
    inherit: true,
  })

  onFieldFocus(index!, 'input', event)
}
// ====================== DevWarning ======================
if (process.env.NODE_ENV !== 'production') {
  const isIndexEmpty = (index: number) => {
    return (
      // Value is empty
      !value.value?.[index]
      // DefaultValue is empty
      && !defaultValue.value?.[index]
    )
  }

  if (
    disabled.value.some(
      (fieldDisabled, index) => fieldDisabled && isIndexEmpty(index) && !allowEmpty.value[index],
    )
  ) {
    warning(
      false,
      '`disabled` should not set with empty `value`. You should set `allowEmpty` or `value` instead.',
    )
  }
}

// ======================== States ========================
const selectorState: RangeSelectorProps = proxyRefs({
  picker,
  generateConfig,
  locale,
  direction: toRef(() => props.direction),
  // Style
  class: toRef(() => clsx(props.className, props.rootClassName, semantic.value[0].root)),
  style: computed(() => ({ ...semantic.value[1].root, ...props.style })),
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
  separator: toRef(() => props.separator),
  clearConfig,
  // Active
  activeIndex: toRef(() => focused.value || mergedOpen.value ? activeIndex.value : null),
  activeHelp: toRef(() => !!internalHoverValues.value),
  allHelp: toRef(() => !!internalHoverValues.value && hoverSource.value === 'preset'),
  focused,
  onFocus: onSelectorFocus,
  onBlur: onSelectorBlur,
  onKeyDown: onSelectorKeyDown,
  onSubmit: () => triggerPartConfirm(null, 'keyboard-submit'),
  value: hoverValues,
  onChange: (date: any, index?: number) => onSelectorChange(date, index!),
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
  disabled,
  // open
  open: mergedOpen,
  onOpenChange: triggerOpen,
  // Click
  onClick: onSelectorClick,
  onClear: onSelectorClear,
  onClearBlur: (event: FocusEvent) => onClearBlur(activeIndex.value, event),
  onClearKeyDown,
  // Invalid
  invalid: submitInvalidates,
  onInvalid: (invalid: boolean, index?: number) => onSelectorInvalid(invalid, index!),
  // Offset
  onActiveInfo: (info: [number, number, number]) => {
    activeInfo.value = info
  },
})

const popupState: PopupState = proxyRefs({
  open: mergedOpen,
  range: true,
  prefixCls,
  tabindex: toRef(() => props.tabindex),
  generateConfig,
  locale,
  direction: toRef(() => props.direction),
  components,
  // Container
  onContainer: (element: HTMLDivElement | undefined) => {
    popupRef.value = element
  },
  onFocus: onPanelFocus,
  onBlur: (event: FocusEvent) => onFieldBlur(activeIndex.value, 'panel', event),
  panelRender: toRef(() => props.panelRender),
  activeInfo,
  // Panel
  picker,
  mode: mergedMode,
  internalMode,
  onPanelChange: triggerModeChange,
  multiplePanel,
  showTime: mergedShowTime,
  showWeek: toRef(() => props.showWeek),
  disabledDate: mergedDisabledDate,
  minDate: toRef(() => props.minDate),
  maxDate: toRef(() => props.maxDate),
  defaultValue,
  value: panelValue,
  onSelect: onPanelSelect,
  pickerValue: currentPickerValue,
  onPickerValueChange: (date: any) => setCurrentPickerValue(date),
  hoverValue: toRef(() => showWeakHover.value && activeHoverValue.value ? [activeHoverValue.value] : null),
  hoverRangeValue: toRef(() => showWeakHover.value ? null : hoverValues.value),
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
  defaultOpenValue: toRef(() => toArray(showTime.value?.defaultOpenValue as any)[activeIndex.value]),
  needConfirm,
  isInvalid: isPopupInvalidateDate,
  onOk: triggerOk,
  onSubmit: (date?: any) => triggerPartConfirm(date, 'confirm'),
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
    range
  >
    <template #default="{ onRoot, onClick: onTriggerClick }">
      <RangeSelector ref="selectorRef" :state="selectorState" :on-root="onRoot" :on-trigger-click="onTriggerClick" />
    </template>
    <template #popup>
      <Popup :state="popupState" />
    </template>
  </PickerTrigger>
</template>
