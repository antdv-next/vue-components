<script setup lang="ts">
import type { InternalMode, PanelMode, PickerMode } from '../interface'
import type { PickerPanelProps } from './interface'
import { clsx, warning } from '@v-c/util'
import { computed, shallowRef, toRef, watch } from 'vue'
import useLocale from '../hooks/useLocale'
import { fillShowTimeConfig, getTimeProps, showTimeKeys } from '../hooks/useTimeConfig'
import useToggleDates from '../hooks/useToggleDates'
import defaultLocale from '../locale/en_US'
import { usePickerContext } from '../PickerInput/context'
import useCellRender from '../PickerInput/hooks/useCellRender'
import { isSame } from '../utils/dateUtil'
import { pickProps, toArray } from '../utils/miscUtil'
import { providePickerHackContext, provideSharedPanelContext, usePickerHackContext } from './context'
import DefaultComponents from './panels'

defineOptions({ name: 'PickerPanel', inheritAttrs: false })

const props = withDefaults(defineProps<PickerPanelProps>(), {
  showTime: undefined,
  showWeek: undefined,
  hideHeader: undefined,
  prevIcon: undefined,
  nextIcon: undefined,
  superPrevIcon: undefined,
  superNextIcon: undefined,
  showNow: undefined,
  showHour: undefined,
  showMinute: undefined,
  showSecond: undefined,
  showMillisecond: undefined,
  use12Hours: undefined,
  hideDisabledOptions: undefined,
  changeOnScroll: undefined,
  multiple: undefined,
})

const pickerContext = usePickerContext()

const mergedPrefixCls = computed(() => pickerContext.value.prefixCls || props.prefixCls || 'vc-picker')
const mergedGenerateConfig = computed(() => props.generateConfig || pickerContext.value.generateConfig)
const mergedLocale = computed(() => props.locale || pickerContext.value.locale || defaultLocale)

// Time
// Only what it needs of the props, or hovering a cell would rebuild all of the below
const timePropsInfo = computed(() => getTimeProps({
  ...pickProps(props, showTimeKeys as unknown as (keyof PickerPanelProps)[]),
  showTime: props.showTime,
  locale: mergedLocale.value,
  picker: props.picker,
}))

const localeTimeProps = computed(() => timePropsInfo.value[1])
const showTimeFormat = computed(() => timePropsInfo.value[2])
const propFormat = computed(() => timePropsInfo.value[3])
const timeProps = computed(() => timePropsInfo.value[0])

const filledLocale = useLocale(mergedLocale, localeTimeProps)

const internalPicker = computed<InternalMode>(() => {
  if (props.picker === 'date' && props.showTime) {
    return 'datetime'
  }
  return props.picker || 'date'
})

const mergedShowTime = computed(() => fillShowTimeConfig(
  internalPicker.value,
  showTimeFormat.value,
  propFormat.value,
  timeProps.value,
  filledLocale.value,
))

const now = computed(() => mergedGenerateConfig.value?.getNow?.())

// Mode
const internalModeState = shallowRef<PanelMode>(props.picker || 'date')
const mergedMode = computed(() => props.mode || internalModeState.value)
function setMergedMode(m: PanelMode) {
  internalModeState.value = m
}

const internalMode = computed(() => mergedMode.value === 'date' && mergedShowTime.value ? 'datetime' : mergedMode.value)

// Toggle
const toggleDates = useToggleDates(mergedGenerateConfig as any, filledLocale, internalPicker)

// Value
const internalValueState = shallowRef(props.defaultValue)
const innerValue = computed(() => props.value !== undefined ? props.value : internalValueState.value)
function setMergedValue(val: any) {
  internalValueState.value = val
}

const mergedValue = computed(() => {
  const vals = toArray(innerValue.value).filter(val => val)
  return props.multiple ? vals : vals.slice(0, 1)
})

function triggerChange(nextValue: any[] | null) {
  // `mergedValue` is a computed: read it before the state update, otherwise
  // an uncontrolled panel compares the new value with itself.
  const prevValue = mergedValue.value
  setMergedValue(nextValue)

  if (props.onChange && (
    nextValue === null
    || prevValue.length !== nextValue.length
    || prevValue.some((ori, index) => !isSame(mergedGenerateConfig.value, filledLocale.value, ori, nextValue[index], internalPicker.value))
  )) {
    props.onChange(props.multiple ? nextValue : nextValue?.[0])
  }
}

function onInternalSelect(newDate: any) {
  props.onSelect?.(newDate)

  if (mergedMode.value === (props.picker || 'date')) {
    const nextValues = props.multiple ? toggleDates(mergedValue.value, newDate) : [newDate]
    triggerChange(nextValues)
  }
}

// PickerValue
const internalPickerValueState = shallowRef(props.defaultPickerValue || mergedValue.value[0] || now.value)
const mergedPickerValue = computed(() => props.pickerValue !== undefined ? props.pickerValue : internalPickerValueState.value)
function setInternalPickerValue(val: any) {
  internalPickerValueState.value = val
}

watch(() => mergedValue.value[0], (val) => {
  if (val && props.pickerValue === undefined) {
    setInternalPickerValue(val)
  }
})

function triggerPanelChange(viewDate?: any, nextMode?: PanelMode) {
  props.onPanelChange?.(viewDate || mergedPickerValue.value, nextMode || mergedMode.value)
}

function setPickerValue(nextPickerValue: any, triggerPanelEvent = false) {
  setInternalPickerValue(nextPickerValue)
  props.onPickerValueChange?.(nextPickerValue)
  if (triggerPanelEvent) {
    triggerPanelChange(nextPickerValue)
  }
}

function triggerModeChange(nextMode: PanelMode, viewDate?: any) {
  setMergedMode(nextMode)
  if (viewDate) {
    setPickerValue(viewDate)
  }
  triggerPanelChange(viewDate, nextMode)
}

function onPanelValueSelect(nextValue: any) {
  onInternalSelect(nextValue)
  setPickerValue(nextValue)

  if (mergedMode.value !== (props.picker || 'date')) {
    const decadeYearQueue: PanelMode[] = ['decade', 'year']
    const decadeYearMonthQueue: PanelMode[] = [...decadeYearQueue, 'month']

    const pickerQueue: Partial<Record<PickerMode, PanelMode[]>> = {
      quarter: [...decadeYearQueue, 'quarter'],
      week: [...decadeYearMonthQueue, 'week'],
      date: [...decadeYearMonthQueue, 'date'],
    }

    const queue = pickerQueue[props.picker || 'date'] || decadeYearMonthQueue
    const index = queue.indexOf(mergedMode.value)
    const nextMode = queue[index + 1]

    if (nextMode) {
      triggerModeChange(nextMode, nextValue)
    }
  }
}

// Hover Date
const hoverRangeDate = computed(() => {
  let start: any
  let end: any

  if (Array.isArray(props.hoverRangeValue)) {
    [start, end] = props.hoverRangeValue
  }
  else {
    start = props.hoverRangeValue
  }

  if (!start && !end) {
    return null
  }

  start = start || end
  end = end || start

  return mergedGenerateConfig.value.isAfter(start, end) ? [end, start] : [start, end]
})

// CellRender
const onInternalCellRender = useCellRender(
  toRef(() => props.cellRender),
  toRef(() => props.dateRender),
  toRef(() => props.monthCellRender),
)

// Shared Context
const sharedPanelContext = computed(() => ({
  classNames: pickerContext.value.classNames?.popup ?? props.classNames ?? {},
  styles: pickerContext.value.styles?.popup ?? props.styles ?? {},
}))

provideSharedPanelContext(sharedPanelContext)

const parentHackContext = usePickerHackContext()
const pickerPanelContext = computed(() => ({
  ...(parentHackContext?.value || {}),
  hideHeader: props.hideHeader,
}))

providePickerHackContext(pickerPanelContext)

if (process.env.NODE_ENV !== 'production') {
  warning(
    !mergedValue.value || mergedValue.value.every(val => mergedGenerateConfig.value.isValidate(val)),
    'Invalidate date pass to `value` or `defaultValue`.',
  )
}

// ========================= Render =========================
const PanelComponent = computed<any>(() =>
  props.components?.[internalMode.value] || DefaultComponents[internalMode.value] || DefaultComponents.date)

function onPanelPickerValueChange(nextPickerValue: any) {
  setPickerValue(nextPickerValue, true)
}
</script>

<!-- The props of the panel are in camelCase, since a given component may not declare them -->
<!-- eslint-disable vue/attribute-hyphenation -->
<template>
  <div
    :tabindex="tabindex"
    :class="clsx(`${mergedPrefixCls}-panel`, direction === 'rtl' && `${mergedPrefixCls}-panel-rtl`)"
    v-bind="$attrs"
  >
    <component
      :is="PanelComponent"
      :showWeek="showWeek"
      :prevIcon="prevIcon"
      :nextIcon="nextIcon"
      :superPrevIcon="superPrevIcon"
      :superNextIcon="superNextIcon"
      :disabledDate="disabledDate"
      :minDate="minDate"
      :maxDate="maxDate"
      :onHover="onHover"
      :showTime="mergedShowTime"
      :prefixCls="mergedPrefixCls"
      :locale="filledLocale"
      :generateConfig="mergedGenerateConfig"
      :onModeChange="triggerModeChange"
      :pickerValue="mergedPickerValue"
      :onPickerValueChange="onPanelPickerValueChange"
      :value="mergedValue[0]"
      :onSelect="onPanelValueSelect"
      :values="mergedValue"
      :cellRender="onInternalCellRender"
      :hoverRangeValue="hoverRangeDate"
      :hoverValue="hoverValue"
    />
  </div>
</template>
