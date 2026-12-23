<script setup lang="ts">
import type { DisabledDate, SharedPanelProps } from '../../interface'
import { computed } from 'vue'
import useStableDate from '../../hooks/useStableDate'
import { formatValue } from '../../utils/dateUtil'
import { providePanelContext, useInfo } from '../context'
import PanelBody from '../PanelBody.vue'
import PanelHeader from '../PanelHeader.vue'

defineOptions({ name: 'MonthPanel', inheritAttrs: false })

const props = withDefaults(defineProps<SharedPanelProps>(), {
  showWeek: undefined,
  prevIcon: undefined,
  nextIcon: undefined,
  superPrevIcon: undefined,
  superNextIcon: undefined,
})

providePanelContext(useInfo(props, () => 'month'))

const baseDate = useStableDate<any>(props, config => config.setMonth(props.pickerValue, 0))

function getCellDate(date: any, offset: number) {
  return props.generateConfig!.addMonth(date, offset)
}

const getCellText = computed(() => {
  const { generateConfig, locale = {} as any } = props
  const { monthFormat } = locale
  if (monthFormat) {
    return (date: any) => formatValue(date, { locale, format: monthFormat, generateConfig: generateConfig! })
  }

  const monthsLocale: string[]
    = locale.shortMonths
      || (generateConfig!.locale.getShortMonths
        ? generateConfig!.locale.getShortMonths(locale.locale)
        : [])
  return (date: any) => monthsLocale[generateConfig!.getMonth(date)]
})

function getCellClassName() {
  return {
    [`${props.prefixCls}-cell-in-view`]: true,
  }
}

const mergedDisabledDate = computed<DisabledDate | undefined>(() => {
  const { disabledDate, generateConfig } = props
  return disabledDate
    ? (currentDate, disabledInfo) => {
        const startDate = generateConfig!.setDate(currentDate, 1)
        const nextMonthStartDate = generateConfig!.setMonth(
          startDate,
          generateConfig!.getMonth(startDate) + 1,
        )
        const endDate = generateConfig!.addDate(nextMonthStartDate, -1)

        return disabledDate(startDate, disabledInfo) && disabledDate(endDate, disabledInfo)
      }
    : undefined
})

const yearText = computed(() => {
  const { generateConfig, locale = {} as any, pickerValue } = props
  return formatValue(pickerValue, {
    locale,
    format: locale.yearFormat || 'YYYY',
    generateConfig: generateConfig!,
  })
})

function offsetYear(distance: number, date: any) {
  return props.generateConfig!.addYear(date, distance)
}

function getStart(date: any) {
  return props.generateConfig!.setMonth(date, 0)
}

function getEnd(date: any) {
  return props.generateConfig!.setMonth(date, 11)
}
</script>

<template>
  <div :class="`${prefixCls}-month-panel`">
    <PanelHeader
      :super-offset="offsetYear"
      :on-change="onPickerValueChange"
      :get-start="getStart"
      :get-end="getEnd"
    >
      <button
        type="button"
        :aria-label="locale?.yearSelect"
        tabindex="-1"
        :class="`${prefixCls}-year-btn`"
        @click="onModeChange?.('year')"
      >
        {{ yearText }}
      </button>
    </PanelHeader>

    <PanelBody
      :disabled-date="mergedDisabledDate"
      :title-format="locale?.fieldMonthFormat"
      :col-num="3"
      :row-num="4"
      :base-date="baseDate"
      :get-cell-date="getCellDate"
      :get-cell-text="getCellText"
      :get-cell-class-name="getCellClassName"
    />
  </div>
</template>
