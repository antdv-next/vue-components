<script setup lang="ts">
import type { PopupProps } from './interface'
import { computed } from 'vue'
import { toArray } from '../../utils/miscUtil'
import { usePickerContext } from '../context'
import Footer from './Footer.vue'
import PopupPanel from './PopupPanel.vue'
import PresetPanel from './PresetPanel.vue'

/** The default node of `panelRender` */
defineOptions({ name: 'PanelLayout' })

const props = defineProps<PopupProps>()

const ctx = usePickerContext()

// ======================== Custom ========================
const valueList = computed(() => toArray<any>(props.state.value).filter(item => item))

const isTimePickerEmptyValue = computed(() => props.state.picker === 'time' && !valueList.value.length)

function getPanelValue() {
  return isTimePickerEmptyValue.value ? props.state.defaultOpenValue : valueList.value
}

function isSubmitDisabled() {
  const { defaultOpenValue, isInvalid } = props.state
  const submitValue = isTimePickerEmptyValue.value
    ? [defaultOpenValue].filter(item => item)
    : valueList.value

  // Empty is invalid
  return !submitValue.length || submitValue.some(val => isInvalid(val))
}

function onFooterSubmit() {
  // For TimePicker, we will additional trigger the value update
  if (isTimePickerEmptyValue.value) {
    props.state.onSelect(props.state.defaultOpenValue)
  }

  props.state.onOk()
  props.state.onSubmit()
}
</script>

<template>
  <div :class="`${ctx.prefixCls}-panel-layout`">
    <PresetPanel
      :prefix-cls="ctx.prefixCls"
      :presets="state.presets"
      :on-click="state.onPresetSubmit"
      :on-hover="state.onPresetHover"
    />
    <div>
      <PopupPanel :state="state" :value="getPanelValue()" />
      <Footer :state="state" :invalid="isSubmitDisabled()" :on-submit="onFooterSubmit" />
    </div>
  </div>
</template>
