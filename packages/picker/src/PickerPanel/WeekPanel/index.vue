<script setup lang="ts">
import type { GenerateConfig } from '../../generate'
import type { SharedPanelProps } from '../../interface'
import { clsx } from '@v-c/util'
import { isInRange, isSameWeek } from '../../utils/dateUtil'
import DatePanel from '../DatePanel/index.vue'

defineOptions({ name: 'WeekPanel', inheritAttrs: false })

const props = withDefaults(defineProps<SharedPanelProps>(), {
  showWeek: undefined,
  prevIcon: undefined,
  nextIcon: undefined,
  superPrevIcon: undefined,
  superNextIcon: undefined,
})

function rowClassName(currentDate: any) {
  const {
    prefixCls,
    generateConfig = {} as GenerateConfig<any>,
    locale = {} as any,
    value,
    hoverValue,
    hoverRangeValue,
  } = props
  const localeName = locale.locale
  const rowPrefixCls = `${prefixCls}-week-panel-row`
  const rangeCls: Record<string, boolean> = {}

  if (hoverRangeValue) {
    const [rangeStart, rangeEnd] = hoverRangeValue
    const isRangeStart = isSameWeek(generateConfig, localeName, rangeStart, currentDate)
    const isRangeEnd = isSameWeek(generateConfig, localeName, rangeEnd, currentDate)

    rangeCls[`${rowPrefixCls}-range-start`] = isRangeStart
    rangeCls[`${rowPrefixCls}-range-end`] = isRangeEnd
    rangeCls[`${rowPrefixCls}-range-hover`]
      = !isRangeStart
        && !isRangeEnd
        && isInRange(generateConfig, rangeStart, rangeEnd, currentDate)
  }

  if (hoverValue) {
    rangeCls[`${rowPrefixCls}-hover`] = hoverValue.some((date: any) =>
      isSameWeek(generateConfig, localeName, currentDate, date),
    )
  }

  return clsx(
    rowPrefixCls,
    {
      [`${rowPrefixCls}-selected`]:
        !hoverRangeValue && isSameWeek(generateConfig, localeName, value, currentDate),
    },
    rangeCls,
  )
}
</script>

<template>
  <DatePanel
    mode="week"
    panel-name="week"
    :row-class-name="rowClassName"
    :prefix-cls="prefixCls"
    :locale="locale"
    :generate-config="generateConfig"
    :picker-value="pickerValue"
    :on-picker-value-change="onPickerValueChange"
    :value="value"
    :on-select="onSelect"
    :values="values"
    :on-mode-change="onModeChange"
    :disabled-date="disabledDate"
    :min-date="minDate"
    :max-date="maxDate"
    :cell-render="cellRender"
    :hover-range-value="hoverRangeValue"
    :hover-value="hoverValue"
    :on-hover="onHover"
    :show-time="showTime"
    :show-week="showWeek"
    :prev-icon="prevIcon"
    :next-icon="nextIcon"
    :super-prev-icon="superPrevIcon"
    :super-next-icon="superNextIcon"
  />
</template>
