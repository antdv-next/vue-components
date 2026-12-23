<script setup lang="ts">
import type { SharedPanelProps } from '../../interface'
import { computed } from 'vue'
import useStableDate from '../../hooks/useStableDate'
import { formatValue } from '../../utils/dateUtil'
import { providePanelContext, useInfo } from '../context'
import PanelBody from '../PanelBody.vue'
import PanelHeader from '../PanelHeader.vue'

defineOptions({ name: 'QuarterPanel', inheritAttrs: false })

const props = withDefaults(defineProps<SharedPanelProps>(), {
  showWeek: undefined,
  prevIcon: undefined,
  nextIcon: undefined,
  superPrevIcon: undefined,
  superNextIcon: undefined,
})

providePanelContext(useInfo(props, () => 'quarter'))

const baseDate = useStableDate<any>(props, config => config.setMonth(props.pickerValue, 0))

function getCellDate(date: any, offset: number) {
  return props.generateConfig!.addMonth(date, offset * 3)
}

const getCellText = computed(() => {
  const { generateConfig, locale = {} as any } = props
  const format = locale.cellQuarterFormat || '[Q]Q'
  return (date: any) => formatValue(date, { locale, format, generateConfig: generateConfig! })
})

function getCellClassName() {
  return {
    [`${props.prefixCls}-cell-in-view`]: true,
  }
}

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
  <div :class="`${prefixCls}-quarter-panel`">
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
      :disabled-date="disabledDate"
      :title-format="locale?.fieldQuarterFormat"
      :col-num="4"
      :row-num="1"
      :base-date="baseDate"
      :get-cell-date="getCellDate"
      :get-cell-text="getCellText"
      :get-cell-class-name="getCellClassName"
    />
  </div>
</template>
