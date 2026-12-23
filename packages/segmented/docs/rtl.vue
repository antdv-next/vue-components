<script setup lang="ts">
import type { SegmentedValue } from '../src'
import { ref } from 'vue'
import Segmented from '../src'
import './assets/style.less'

const direction = ref<'rtl' | 'ltr'>('rtl')

const onChange = (value: SegmentedValue) => console.log(value, typeof value)
</script>

<template>
  <div class="wrapper">
    <button style="padding: 0 8px; margin-right: 8px" @click="direction = 'rtl'">
      rtl
    </button>
    <button style="padding: 0 8px" @click="direction = 'ltr'">
      ltr
    </button>
    <p style="margin-bottom: 8px" />
    <Segmented :options="['iOS', 'Android', 'Web']" :direction="direction" @change="onChange" />
  </div>
</template>
