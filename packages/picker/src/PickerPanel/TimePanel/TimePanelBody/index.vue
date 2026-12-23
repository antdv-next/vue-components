<script setup lang="ts">
import type { SharedTimeProps } from '../../../interface'
import type { Unit } from '../../interface'
import { clsx, isNonNullable } from '@v-c/util'
import { computed } from 'vue'
import useTimeInfo from '../../../hooks/useTimeInfo'
import { formatValue } from '../../../utils/dateUtil'
import { usePanelContext, usePickerHackContext } from '../../context'
import TimeColumn from './TimeColumn.vue'

defineOptions({ name: 'TimePanelBody', inheritAttrs: false })

const props = withDefaults(defineProps<SharedTimeProps>(), {
  showNow: undefined,
  showHour: undefined,
  showMinute: undefined,
  showSecond: undefined,
  showMillisecond: undefined,
  use12Hours: undefined,
  hideDisabledOptions: undefined,
  changeOnScroll: undefined,
})

function isAM(hour: number) {
  return hour < 12
}

const context = usePanelContext()!
const pickerHackContext = usePickerHackContext()

const mergedValue = computed(() => context.value.values?.[0] || null)
const generateConfig = computed(() => context.value.generateConfig!)

const [getValidTime, rowHourUnits, getMinuteUnits, getSecondUnits, getMillisecondUnits] = useTimeInfo(
  generateConfig,
  computed(() => props as any),
  mergedValue,
)

function getUnitValue(func: 'getHour' | 'getMinute' | 'getSecond' | 'getMillisecond') {
  const val = mergedValue.value
  const pickerVal = context.value.pickerValue
  const valueUnitVal = val && generateConfig.value[func](val)
  const pickerUnitValue = pickerVal && generateConfig.value[func](pickerVal)
  return [valueUnitVal, pickerUnitValue] as const
}

function getEnabled(units: Unit<number>[], val: number | null | undefined) {
  const enabledUnits = units.filter(unit => !unit.disabled)
  return val ?? enabledUnits?.[0]?.value
}

// ========================= Units ==========================
const timeInfo = computed(() => {
  const [hour, pickerHour] = getUnitValue('getHour')
  const [minute, pickerMinute] = getUnitValue('getMinute')
  const [second, pickerSecond] = getUnitValue('getSecond')
  const [millisecond, pickerMillisecond] = getUnitValue('getMillisecond')
  const meridiem = hour === null ? null : isAM(hour as number) ? 'am' : 'pm'

  // Hours
  const hourUnits = props.use12Hours
    ? rowHourUnits.value.filter(h => isAM(h.value as number) === isAM(hour as number))
    : rowHourUnits.value

  // Minutes
  const validHour = getEnabled(rowHourUnits.value, hour as number)
  const minuteUnits = getMinuteUnits(validHour)

  // Seconds
  const validMinute = getEnabled(minuteUnits, minute as number)
  const secondUnits = getSecondUnits(validHour, validMinute)

  // Milliseconds
  const validSecond = getEnabled(secondUnits, second as number)
  const millisecondUnits = getMillisecondUnits(validHour, validMinute, validSecond)

  const validMillisecond = getEnabled(millisecondUnits, millisecond as number)

  return {
    hour,
    minute,
    second,
    millisecond,
    meridiem,
    pickerHour,
    pickerMinute,
    pickerSecond,
    pickerMillisecond,
    validHour,
    validMinute,
    validSecond,
    validMillisecond,
    hourUnits,
    minuteUnits,
    secondUnits,
    millisecondUnits,
  }
})

// Meridiem
const meridiemUnits = computed(() => {
  if (!props.use12Hours) {
    return []
  }
  const base = generateConfig.value.getNow()
  const amDate = generateConfig.value.setHour(base, 9)
  const pmDate = generateConfig.value.setHour(base, 15)

  const formatMeridiem = (date: any, defaultLabel: string) => {
    const { locale } = context.value
    const { cellMeridiemFormat } = locale ?? {} as any
    return cellMeridiemFormat
      ? formatValue(date, {
          generateConfig: generateConfig.value,
          locale: locale!,
          format: cellMeridiemFormat,
        })
      : defaultLabel
  }

  return [
    {
      label: formatMeridiem(amDate, 'AM'),
      value: 'am',
      disabled: rowHourUnits.value.every(h => h.disabled || !isAM(h.value as number)),
    },
    {
      label: formatMeridiem(pmDate, 'PM'),
      value: 'pm',
      disabled: rowHourUnits.value.every(h => h.disabled || isAM(h.value as number)),
    },
  ]
})

// ========================= Change =========================
function getTriggerDateTmpl() {
  const {
    hour,
    minute,
    second,
    millisecond,
    pickerHour,
    pickerMinute,
    pickerSecond,
    pickerMillisecond,
    validHour,
    validMinute,
    validSecond,
    validMillisecond,
  } = timeInfo.value

  let tmpl = mergedValue.value || context.value.pickerValue || generateConfig.value.getNow()
  if (isNonNullable(hour)) {
    tmpl = generateConfig.value.setHour(tmpl, hour!)
    tmpl = generateConfig.value.setMinute(tmpl, minute!)
    tmpl = generateConfig.value.setSecond(tmpl, second!)
    tmpl = generateConfig.value.setMillisecond(tmpl, millisecond!)
  }
  else if (isNonNullable(pickerHour)) {
    tmpl = generateConfig.value.setHour(tmpl, pickerHour!)
    tmpl = generateConfig.value.setMinute(tmpl, pickerMinute!)
    tmpl = generateConfig.value.setSecond(tmpl, pickerSecond!)
    tmpl = generateConfig.value.setMillisecond(tmpl, pickerMillisecond!)
  }
  else if (isNonNullable(validHour)) {
    tmpl = generateConfig.value.setHour(tmpl, validHour)
    tmpl = generateConfig.value.setMinute(tmpl, validMinute)
    tmpl = generateConfig.value.setSecond(tmpl, validSecond)
    tmpl = generateConfig.value.setMillisecond(tmpl, validMillisecond)
  }
  return tmpl
}

function fillColumnValue(
  val: number | string,
  func: 'setHour' | 'setMinute' | 'setSecond' | 'setMillisecond',
) {
  if (val === null) {
    return null
  }
  return generateConfig.value[func](getTriggerDateTmpl(), val as any)
}

function getMeridiemTime(val: number | string) {
  if (val === null) {
    return null
  }
  const hour = timeInfo.value.hour as number
  if (val === 'am' && !isAM(hour)) {
    return generateConfig.value.setHour(getTriggerDateTmpl(), hour - 12)
  }
  else if (val === 'pm' && isAM(hour)) {
    return generateConfig.value.setHour(getTriggerDateTmpl(), hour + 12)
  }
  return getTriggerDateTmpl()
}

const getNextHourTime = (val: number | string) => fillColumnValue(val, 'setHour')
const getNextMinuteTime = (val: number | string) => fillColumnValue(val, 'setMinute')
const getNextSecondTime = (val: number | string) => fillColumnValue(val, 'setSecond')
const getNextMillisecondTime = (val: number | string) => fillColumnValue(val, 'setMillisecond')

function triggerChange(nextDate: any) {
  const validateDate = getValidTime(nextDate)
  context.value.onSelect(validateDate)
}

const onHourChange = (val: number | string) => triggerChange(getNextHourTime(val))
const onMinuteChange = (val: number | string) => triggerChange(getNextMinuteTime(val))
const onSecondChange = (val: number | string) => triggerChange(getNextSecondTime(val))
const onMillisecondChange = (val: number | string) => triggerChange(getNextMillisecondTime(val))
const onMeridiemChange = (val: number | string) => triggerChange(getMeridiemTime(val))

const onHourHover = (val: number | string) => context.value.onHover?.(getNextHourTime(val))
const onMinuteHover = (val: number | string) => context.value.onHover?.(getNextMinuteTime(val))
const onSecondHover = (val: number | string) => context.value.onHover?.(getNextSecondTime(val))
const onMillisecondHover = (val: number | string) => context.value.onHover?.(getNextMillisecondTime(val))
const onMeridiemHover = (val: number | string) => context.value.onHover?.(getMeridiemTime(val))

const onDblClick = () => pickerHackContext?.value?.onCellDblClick?.()
</script>

<template>
  <div :class="clsx(`${context.prefixCls}-content`, context.classNames?.content)" :style="context.styles?.content">
    <TimeColumn
      v-if="showHour"
      :units="timeInfo.hourUnits"
      :value="timeInfo.hour!"
      :optional-value="timeInfo.pickerHour!"
      type="hour"
      :on-change="onHourChange"
      :on-hover="onHourHover"
      :on-dbl-click="onDblClick"
      :change-on-scroll="changeOnScroll"
    />
    <TimeColumn
      v-if="showMinute"
      :units="timeInfo.minuteUnits"
      :value="timeInfo.minute!"
      :optional-value="timeInfo.pickerMinute!"
      type="minute"
      :on-change="onMinuteChange"
      :on-hover="onMinuteHover"
      :on-dbl-click="onDblClick"
      :change-on-scroll="changeOnScroll"
    />
    <TimeColumn
      v-if="showSecond"
      :units="timeInfo.secondUnits"
      :value="timeInfo.second!"
      :optional-value="timeInfo.pickerSecond!"
      type="second"
      :on-change="onSecondChange"
      :on-hover="onSecondHover"
      :on-dbl-click="onDblClick"
      :change-on-scroll="changeOnScroll"
    />
    <TimeColumn
      v-if="showMillisecond"
      :units="timeInfo.millisecondUnits"
      :value="timeInfo.millisecond!"
      :optional-value="timeInfo.pickerMillisecond!"
      type="millisecond"
      :on-change="onMillisecondChange"
      :on-hover="onMillisecondHover"
      :on-dbl-click="onDblClick"
      :change-on-scroll="changeOnScroll"
    />
    <TimeColumn
      v-if="use12Hours"
      :units="meridiemUnits"
      :value="timeInfo.meridiem!"
      type="meridiem"
      :on-change="onMeridiemChange"
      :on-hover="onMeridiemHover"
      :on-dbl-click="onDblClick"
      :change-on-scroll="changeOnScroll"
    />
  </div>
</template>
