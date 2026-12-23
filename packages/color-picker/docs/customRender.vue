<script setup lang="ts">
import type { Color } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { computed, ref } from 'vue'
import ColorPicker from '../src'
import CustomPanel from './parts/CustomPanel.vue'

function toHexFormat(value?: string) {
  return value?.replace(/[^0-9a-fA-F#]/g, '').slice(0, 9) || ''
}
const colorValue = ref<Color | string>('#163cff')
const color = computed(() =>
  typeof colorValue.value === 'string'
    ? colorValue.value
    : colorValue.value.a < 1
      ? colorValue.value.toHexString()
      : colorValue.value.toHexString())

function panelRender(panel: any) {
  return createNode(
    CustomPanel,
    () => ({
      value: color.value,
      onInput: (value: string) => {
        colorValue.value = toHexFormat(value)
      },
    }),
    { default: () => panel },
  )
}
</script>

<template>
  <div style="width: 240px">
    <ColorPicker v-model:value="colorValue" :panel-render="panelRender" />
  </div>
</template>

<style scoped>

</style>
