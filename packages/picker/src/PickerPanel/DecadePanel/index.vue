<script setup lang="ts">
import type { DisabledDate, SharedPanelProps } from '../../interface'
import { computed } from 'vue'
import useStableDate from '../../hooks/useStableDate'
import { formatValue, isInRange, isSameDecade } from '../../utils/dateUtil'
import { providePanelContext, useInfo } from '../context'
import PanelBody from '../PanelBody.vue'
import PanelHeader from '../PanelHeader.vue'

defineOptions({ name: 'DecadePanel', inheritAttrs: false })

const props = withDefaults(defineProps<SharedPanelProps>(), {
  showWeek: undefined,
  prevIcon: undefined,
  nextIcon: undefined,
  superPrevIcon: undefined,
  superNextIcon: undefined,
})

providePanelContext(useInfo(props, () => 'decade'))

function getStartYear(date: any) {
  const generateConfig = props.generateConfig!
  const startYear = Math.floor(generateConfig.getYear(date) / 100) * 100
  return generateConfig.setYear(date, startYear)
}

function getEndYear(date: any) {
  const startYear = getStartYear(date)
  return props.generateConfig!.addYear(startYear, 99)
}

const startYearDate = useStableDate<any>(props, () => getStartYear(props.pickerValue))
const endYearDate = computed(() => getEndYear(startYearDate.value))

const baseDate = computed(() => props.generateConfig!.addYear(startYearDate.value, -10))

function getCellDate(date: any, offset: number) {
  return props.generateConfig!.addYear(date, offset * 10)
}

const getCellText = computed(() => {
  const generateConfig = props.generateConfig!
  const { locale = {} as any } = props
  const config = { locale, format: locale.cellYearFormat || 'YYYY', generateConfig }
  return (date: any) => `${formatValue(date, config)}-${formatValue(generateConfig.addYear(date, 9), config)}`
})

const getCellClassName = computed(() => {
  const generateConfig = props.generateConfig!
  const { prefixCls } = props
  const start = startYearDate.value
  const end = endYearDate.value
  return (date: any) => ({
    [`${prefixCls}-cell-in-view`]:
      isSameDecade(generateConfig, date, start)
      || isSameDecade(generateConfig, date, end)
      || isInRange(generateConfig, start, end, date),
  })
})

const mergedDisabledDate = computed<DisabledDate | undefined>(() => {
  const { disabledDate } = props
  const generateConfig = props.generateConfig!
  return disabledDate
    ? (currentDate, disabledInfo) => {
        const baseStartDate = generateConfig.setDate(currentDate, 1)
        const baseStartMonth = generateConfig.setMonth(baseStartDate, 0)
        const baseStartYear = generateConfig.setYear(
          baseStartMonth,
          Math.floor(generateConfig.getYear(baseStartMonth) / 10) * 10,
        )
        const baseEndYear = generateConfig.addYear(baseStartYear, 10)
        const baseEndDate = generateConfig.addDate(baseEndYear, -1)
        return disabledDate(baseStartYear, disabledInfo) && disabledDate(baseEndDate, disabledInfo)
      }
    : undefined
})

const yearText = computed(() => {
  const { generateConfig, locale = {} as any } = props
  const config = { locale, format: locale.yearFormat || 'YYYY', generateConfig: generateConfig! }
  return `${formatValue(startYearDate.value, config)}-${formatValue(endYearDate.value, config)}`
})

function offsetCentury(distance: number, date: any) {
  return props.generateConfig!.addYear(date, distance * 100)
}
</script>

<template>
  <div :class="`${prefixCls}-decade-panel`">
    <PanelHeader
      :super-offset="offsetCentury"
      :on-change="onPickerValueChange"
      :get-start="getStartYear"
      :get-end="getEndYear"
    >
      {{ yearText }}
    </PanelHeader>

    <PanelBody
      :disabled-date="mergedDisabledDate"
      :col-num="3"
      :row-num="4"
      :base-date="baseDate"
      :get-cell-date="getCellDate"
      :get-cell-text="getCellText"
      :get-cell-class-name="getCellClassName"
    />
  </div>
</template>
