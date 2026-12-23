<script setup lang="ts">
import type { SharedPanelProps } from '../../interface'
import { computed } from 'vue'
import useTimeInfo from '../../hooks/useTimeInfo'
import { fillTime } from '../../utils/dateUtil'
import DatePanel from '../DatePanel/index.vue'
import TimePanel from '../TimePanel/index.vue'

defineOptions({ name: 'DateTimePanel', inheritAttrs: false })

const props = withDefaults(defineProps<SharedPanelProps>(), {
  showWeek: undefined,
  prevIcon: undefined,
  nextIcon: undefined,
  superPrevIcon: undefined,
  superNextIcon: undefined,
})

const generateConfig = computed(() => props.generateConfig!)
const showTime = computed(() => (typeof props.showTime === 'object' ? props.showTime : {}))

const [getValidTime] = useTimeInfo(generateConfig, showTime)

function mergeTime(date: any) {
  const { value, pickerValue } = props
  return fillTime(generateConfig.value, date, value || pickerValue)
}

function onDateHover(date: any) {
  props.onHover?.(date ? mergeTime(date) : date)
}

function onDateSelect(date: any) {
  const cloneDate = mergeTime(date)
  props.onSelect?.(getValidTime(cloneDate, cloneDate))
}
</script>

<template>
  <div :class="`${prefixCls}-datetime-panel`">
    <DatePanel
      :prefix-cls="prefixCls"
      :locale="locale"
      :generate-config="props.generateConfig"
      :picker-value="pickerValue"
      :on-picker-value-change="onPickerValueChange"
      :value="value"
      :on-select="onDateSelect"
      :values="values"
      :on-mode-change="onModeChange"
      :disabled-date="disabledDate"
      :min-date="minDate"
      :max-date="maxDate"
      :cell-render="cellRender"
      :hover-range-value="hoverRangeValue"
      :hover-value="hoverValue"
      :on-hover="onDateHover"
      :show-time="props.showTime"
      :show-week="showWeek"
      :prev-icon="prevIcon"
      :next-icon="nextIcon"
      :super-prev-icon="superPrevIcon"
      :super-next-icon="superNextIcon"
    />
    <TimePanel
      :prefix-cls="prefixCls"
      :locale="locale"
      :generate-config="props.generateConfig"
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
      :show-time="props.showTime"
      :show-week="showWeek"
      :prev-icon="prevIcon"
      :next-icon="nextIcon"
      :super-prev-icon="superPrevIcon"
      :super-next-icon="superNextIcon"
    />
  </div>
</template>
