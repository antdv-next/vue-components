<script setup lang="ts">
import type { RateProps } from '../src'
import { ref } from 'vue'
import Rate from '../src'

defineProps<{ rate: RateProps }>()

const value = ref(2)
const rateRef = ref()
defineExpose({ rate: rateRef, value })
</script>

<template>
  <Rate ref="rateRef" v-bind="rate" :value="value" class="mine" data-id="x" @change="value = $event" />
</template>
