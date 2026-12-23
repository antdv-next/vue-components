<script setup lang="ts">
import type { PopupPanelProps } from './interface'
import { computed } from 'vue'
import { usePickerContext } from '../context'
import { offsetPanelDate } from '../hooks/useRangePickerValue'
import PickerPanelProvider from './PickerPanelProvider.vue'

defineOptions({ name: 'PopupPanel', inheritAttrs: false })

const props = withDefaults(defineProps<PopupPanelProps>(), { value: undefined })

const ctx = usePickerContext()

// ======================== Offset ========================
function internalOffsetDate(date: any, offset: number) {
  return offsetPanelDate(ctx.value.generateConfig, props.state.picker, date, offset)
}

const nextPickerValue = computed(() => internalOffsetDate(props.state.pickerValue, 1))

// Outside
function onSecondPickerValueChange(nextDate: any) {
  props.state.onPickerValueChange(internalOffsetDate(nextDate, -1))
}
</script>

<template>
  <div v-if="state.multiplePanel" :class="`${ctx.prefixCls}-panels`">
    <PickerPanelProvider
      :state="state"
      :value="value"
      :picker-value="state.pickerValue"
      :on-picker-value-change="state.onPickerValueChange"
      hide-next
    />
    <PickerPanelProvider
      :state="state"
      :value="value"
      :picker-value="nextPickerValue"
      :on-picker-value-change="onSecondPickerValueChange"
      hide-prev
    />
  </div>
  <PickerPanelProvider
    v-else
    :state="state"
    :value="value"
    :picker-value="state.pickerValue"
    :on-picker-value-change="state.onPickerValueChange"
  />
</template>
