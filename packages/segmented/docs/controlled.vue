<script setup lang="ts">
import type { SegmentedValue } from '../src'
import { ref } from 'vue'
import Segmented from '../src'
import './assets/style.less'

const value = ref<SegmentedValue>('Web3')

function onChange(val: SegmentedValue) {
  value.value = val
}
</script>

<template>
  <div>
    <Segmented :options="['iOS', 'Android', 'Web3']" :value="value" @change="onChange" />&nbsp;&nbsp;<Segmented :options="['iOS', 'Android', 'Web3']" :value="value" @change="onChange" />
  </div>
</template>
