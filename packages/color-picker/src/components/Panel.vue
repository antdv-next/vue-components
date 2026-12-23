<script setup lang="ts">
import type { BaseColorPickerProps, BaseSliderProps } from '../interface'
import ColorBlock from './ColorBlock.vue'
import Picker from './Picker.vue'

/** What `panelRender` gets. A component, so that there is one node to pass on in both modes. */
defineOptions({ name: 'Panel', inheritAttrs: false })

defineProps<{
  prefixCls: string
  color: string
  /** Component of both sliders */
  slider: any
  pickerProps: BaseColorPickerProps & { prefixCls: string }
  hueProps: BaseSliderProps
  /** Without it there is no alpha slider */
  alphaProps?: BaseSliderProps
}>()
</script>

<template>
  <Picker v-bind="pickerProps" />
  <div :class="`${prefixCls}-slider-container`">
    <div :class="[`${prefixCls}-slider-group`, !alphaProps && `${prefixCls}-slider-group-disabled-alpha`]">
      <component :is="slider" v-bind="hueProps" />
      <component :is="slider" v-if="alphaProps" v-bind="alphaProps" />
    </div>
    <ColorBlock :color="color" :prefix-cls="prefixCls" />
  </div>
</template>
