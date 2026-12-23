<script setup lang="ts">
import type { SegmentedValue } from '../src'
import { shallowRef } from 'vue'
import Segmented from '../src'

const last = shallowRef<SegmentedValue>()
const onChange = (value: SegmentedValue) => last.value = value
</script>

<template>
  <div class="wrapper">
    <Segmented name="last-change1" default-value="Android" :options="['iOS', 'Android', 'Web']" @change="onChange" />
  </div>
  <div class="wrapper">
    <Segmented name="last-change2" vertical :options="['iOS', 'Android', 'Web']" @change="onChange" />
  </div>
  <div class="wrapper">
    <Segmented name="last-change3" :options="[13333333333, 157110000, 12110086]" @change="onChange" />
  </div>
  <div class="wrapper">
    <Segmented name="last-change4" disabled :options="['iOS', 'Android', 'Web']" @change="onChange" />
  </div>
  <div class="wrapper">
    <Segmented name="last-change5" :options="['iOS', { label: 'Android', value: 'Android', disabled: true }, 'Web']" @change="onChange" />
  </div>
  <p>Last change: <span class="last">{{ last }}</span></p>
</template>
