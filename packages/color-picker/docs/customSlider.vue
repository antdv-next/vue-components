<script setup lang="ts">
import { ref } from 'vue'
import ColorPicker from '../src'
import NativeSlider from './parts/NativeSlider.vue'

const value = ref('#1677ff')
const components: any = { slider: NativeSlider }
</script>

<template>
  <div style="width: 260px;">
    <ColorPicker v-model:value="value" value-format="hex" :components="components" />
    <span>value: {{ value }}</span>
  </div>
</template>
