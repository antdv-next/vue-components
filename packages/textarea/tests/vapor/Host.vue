<script setup lang="ts">
import { shallowRef } from 'vue'
import TextArea from '../../src'

defineProps<{ show: boolean, unit?: string }>()

const value = shallowRef('a')
const field = shallowRef()
defineExpose({ field })

function onChange(e: any) {
  value.value = e.target.value.toUpperCase()
}
</script>

<template>
  <TextArea
    v-if="show"
    ref="field"
    :value="value"
    :suffix="unit"
    :show-count="{ formatter: ({ count }) => `${count} letters` }"
    allow-clear
    rows="3"
    @change="onChange"
  />
</template>
