<script setup lang="ts">
import type { DisabledDate, SharedPanelProps } from '../../interface'
import { computed } from 'vue'
import useStableDate from '../../hooks/useStableDate'
import { formatValue, isInRange, isSameYear } from '../../utils/dateUtil'
import { providePanelContext, useInfo } from '../context'
import PanelBody from '../PanelBody.vue'
import PanelHeader from '../PanelHeader.vue'

defineOptions({ name: 'YearPanel', inheritAttrs: false })

const props = withDefaults(defineProps<SharedPanelProps>(), {
  showWeek: undefined,
  prevIcon: undefined,
  nextIcon: undefined,
  superPrevIcon: undefined,
  superNextIcon: undefined,
})

providePanelContext(useInfo(props, () => 'year'))

function getStartYear(date: any) {
  const generateConfig = props.generateConfig!
  const startYear = Math.floor(generateConfig.getYear(date) / 10) * 10
  return generateConfig.setYear(date, startYear)
}

function getEndYear(date: any) {
  const startYear = getStartYear(date)
  return props.generateConfig!.addYear(startYear, 9)
}

const startYearDate = useStableDate<any>(props, () => getStartYear(props.pickerValue))
const endYearDate = computed(() => getEndYear(startYearDate.value))

const baseDate = computed(() => props.generateConfig!.addYear(startYearDate.value, -1))

function getCellDate(date: any, offset: number) {
  return props.generateConfig!.addYear(date, offset)
}

const getCellText = computed(() => {
  const { generateConfig, locale = {} as any } = props
  const format = locale.cellYearFormat || 'YYYY'
  return (date: any) => formatValue(date, { locale, format, generateConfig: generateConfig! })
})

const getCellClassName = computed(() => {
  const generateConfig = props.generateConfig!
  const { prefixCls } = props
  const start = startYearDate.value
  const end = endYearDate.value
  return (date: any) => ({
    [`${prefixCls}-cell-in-view`]:
      isSameYear(generateConfig, date, start)
      || isSameYear(generateConfig, date, end)
      || isInRange(generateConfig, start, end, date),
  })
})

const mergedDisabledDate = computed<DisabledDate | undefined>(() => {
  const { disabledDate } = props
  const generateConfig = props.generateConfig!
  return disabledDate
    ? (currentDate, disabledInfo) => {
        const startMonth = generateConfig.setMonth(currentDate, 0)
        const startDate = generateConfig.setDate(startMonth, 1)
        const endMonth = generateConfig.addYear(startDate, 1)
        const endDate = generateConfig.addDate(endMonth, -1)
        return disabledDate(startDate, disabledInfo) && disabledDate(endDate, disabledInfo)
      }
    : undefined
})

const yearText = computed(() => {
  const { generateConfig, locale = {} as any } = props
  const config = { locale, format: locale.yearFormat || 'YYYY', generateConfig: generateConfig! }
  return `${formatValue(startYearDate.value, config)}-${formatValue(endYearDate.value, config)}`
})

function offsetDecade(distance: number, date: any) {
  return props.generateConfig!.addYear(date, distance * 10)
}
</script>

<template>
  <div :class="`${prefixCls}-year-panel`">
    <PanelHeader
      :super-offset="offsetDecade"
      :on-change="onPickerValueChange"
      :get-start="getStartYear"
      :get-end="getEndYear"
    >
      <button
        type="button"
        :aria-label="locale?.decadeSelect"
        tabindex="-1"
        :class="`${prefixCls}-decade-btn`"
        @click="onModeChange?.('decade')"
      >
        {{ yearText }}
      </button>
    </PanelHeader>

    <PanelBody
      :disabled-date="mergedDisabledDate"
      :title-format="locale?.fieldYearFormat"
      :col-num="3"
      :row-num="4"
      :base-date="baseDate"
      :get-cell-date="getCellDate"
      :get-cell-text="getCellText"
      :get-cell-class-name="getCellClassName"
    />
  </div>
</template>
