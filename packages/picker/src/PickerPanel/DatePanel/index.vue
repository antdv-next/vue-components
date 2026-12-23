<script setup lang="ts">
import type { DatePanelProps, PanelHeaderCell } from '../interface'
import { clsx } from '@v-c/util'
import { computed } from 'vue'
import useStableDate from '../../hooks/useStableDate'
import {
  formatValue,
  getWeekStartDate,
  isSameDate,
  isSameMonth,
  WEEK_DAY_COUNT,
} from '../../utils/dateUtil'
import { providePanelContext, useInfo } from '../context'
import PanelBody from '../PanelBody.vue'
import PanelHeader from '../PanelHeader.vue'

defineOptions({ name: 'DatePanel', inheritAttrs: false })

const props = withDefaults(defineProps<DatePanelProps>(), {
  cellSelection: undefined,
  showWeek: undefined,
  prevIcon: undefined,
  nextIcon: undefined,
  superPrevIcon: undefined,
  superNextIcon: undefined,
})

const panelContext = useInfo(props, () => props.mode || 'date')
providePanelContext(panelContext)

const panelPrefixCls = computed(() => `${props.prefixCls}-${props.panelName ?? 'date'}-panel`)
const isWeek = computed(() => props.mode === 'week')

const baseDate = useStableDate<any>(
  props,
  generateConfig => getWeekStartDate(props.locale!.locale, generateConfig, generateConfig.setDate(props.pickerValue, 1)),
)

// =========================== PrefixColumn ===========================
const prefixColumn = computed(() => (props.showWeek === undefined ? isWeek.value : props.showWeek)
  ? (date: any) => props.generateConfig?.locale.getWeek?.(props.locale!.locale, date)
  : undefined)

// ========================= Cells ==========================
const headerCells = computed(() => {
  const { locale, generateConfig } = props
  const weekFirstDay = generateConfig?.locale?.getWeekFirstDay?.(locale!.locale) ?? 0
  const weekDaysLocale: string[]
    = locale?.shortWeekDays
      || (generateConfig?.locale?.getShortWeekDays
        ? generateConfig.locale.getShortWeekDays(locale!.locale)
        : [])

  const cells: PanelHeaderCell[] = []
  if (prefixColumn.value) {
    cells.push({ text: locale!.week, hidden: true })
  }
  for (let i = 0; i < WEEK_DAY_COUNT; i += 1) {
    cells.push({ text: weekDaysLocale[(i + weekFirstDay) % WEEK_DAY_COUNT] })
  }
  return cells
})

function getCellDate(date: any, offset: number) {
  return props.generateConfig?.addDate?.(date, offset)
}

const getCellText = computed(() => {
  const { locale, generateConfig } = props
  const format = locale?.cellDateFormat || locale?.dayFormat || 'D'
  return (date: any) => formatValue(date, { locale: locale!, format, generateConfig: generateConfig! })
})

const getCellClassName = computed(() => {
  const { prefixCls, generateConfig, pickerValue } = props
  const { now } = panelContext.value
  return (date: any) => ({
    [`${prefixCls}-cell-in-view`]: isSameMonth(generateConfig!, date, pickerValue),
    [`${prefixCls}-cell-today`]: isSameDate(generateConfig!, date, now),
  })
})

// ========================= Header =========================
const yearText = computed(() => {
  const { locale, generateConfig, pickerValue } = props
  return formatValue(pickerValue, {
    locale: locale!,
    format: locale?.yearFormat || 'YYYY',
    generateConfig: generateConfig!,
  })
})

const monthText = computed(() => {
  const { locale, generateConfig, pickerValue } = props
  if (locale?.monthFormat) {
    return formatValue(pickerValue, { locale, format: locale.monthFormat, generateConfig: generateConfig! })
  }
  const monthsLocale: string[]
    = locale?.shortMonths
      || (generateConfig?.locale?.getShortMonths
        ? generateConfig.locale.getShortMonths?.(locale!.locale)
        : [])
  return monthsLocale[generateConfig?.getMonth?.(pickerValue) as number]
})

const headerNodes = computed(() => props.locale?.monthBeforeYear
  ? ['month', 'year'] as const
  : ['year', 'month'] as const)

function offsetMonth(distance: number, date: any) {
  return props.generateConfig?.addMonth?.(date, distance)
}

function offsetYear(distance: number, date: any) {
  return props.generateConfig?.addYear?.(date, distance)
}

function getStart(date: any) {
  return props.generateConfig?.setDate?.(date, 1)
}

function getEnd(date: any) {
  const { generateConfig } = props
  let clone = generateConfig?.setDate?.(date, 1)
  clone = generateConfig?.addMonth(clone!, 1)
  return generateConfig?.addDate(clone!, -1)
}
</script>

<template>
  <div :class="clsx(panelPrefixCls, showWeek && `${panelPrefixCls}-show-week`)">
    <PanelHeader
      :offset="offsetMonth"
      :super-offset="offsetYear"
      :on-change="onPickerValueChange"
      :get-start="getStart"
      :get-end="getEnd"
    >
      <button
        v-for="type in headerNodes"
        :key="type"
        type="button"
        :aria-label="type === 'year' ? locale?.yearSelect : locale?.monthSelect"
        tabindex="-1"
        :class="`${prefixCls}-${type}-btn`"
        @click="onModeChange?.(type, pickerValue)"
      >
        {{ type === 'year' ? yearText : monthText }}
      </button>
    </PanelHeader>

    <PanelBody
      :row-class-name="rowClassName"
      :title-format="locale?.fieldDateFormat"
      :col-num="WEEK_DAY_COUNT"
      :row-num="6"
      :base-date="baseDate"
      :header-cells="headerCells"
      :get-cell-date="getCellDate"
      :get-cell-text="getCellText"
      :get-cell-class-name="getCellClassName"
      :prefix-column="prefixColumn"
      :cell-selection="!isWeek"
      :disabled-date="disabledDate"
    />
  </div>
</template>
