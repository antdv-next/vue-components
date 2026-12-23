<script setup lang="ts">
import type { PickerPanelProviderProps } from './interface'
import { shallowRef } from 'vue'
import PickerPanel from '../../PickerPanel'
import { providePickerHackContext } from '../../PickerPanel/context'

defineOptions({ name: 'PickerPanelProvider', inheritAttrs: false })

const props = defineProps<PickerPanelProviderProps>()

providePickerHackContext(shallowRef({
  hidePrev: props.hidePrev,
  hideNext: props.hideNext,
  onCellDblClick: () => {
    if (props.state.needConfirm) {
      props.state.onSubmit()
    }
  },
}))
</script>

<template>
  <PickerPanel
    :tabindex="state.tabindex"
    :prefix-cls="state.prefixCls"
    :direction="state.direction"
    :locale="state.locale"
    :generate-config="state.generateConfig"
    :picker="state.picker"
    :mode="state.mode"
    :on-panel-change="state.onPanelChange"
    :multiple="state.multiple"
    :default-value="state.defaultValue"
    :value="value"
    :on-select="state.onSelect"
    :picker-value="pickerValue"
    :on-picker-value-change="onPickerValueChange"
    :show-time="state.showTime ?? undefined"
    :show-week="state.showWeek"
    :disabled-date="state.disabledDate"
    :min-date="state.minDate"
    :max-date="state.maxDate"
    :hover-value="state.hoverValue ?? undefined"
    :hover-range-value="state.hoverRangeValue ?? undefined"
    :on-hover="state.onHover"
    :cell-render="state.cellRender"
    :components="state.components"
    :hide-header="state.picker === 'time'"
    :prev-icon="state.prevIcon"
    :next-icon="state.nextIcon"
    :super-prev-icon="state.superPrevIcon"
    :super-next-icon="state.superNextIcon"
  />
</template>
