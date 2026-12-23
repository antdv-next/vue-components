<script setup lang="ts">
import type { SegmentedValue } from '../src'
import Segmented from '../src'
import './assets/style.less'

const onChange = (value: SegmentedValue) => console.log(value, typeof value)
</script>

<template>
  <div>
    <div class="wrapper">
      <Segmented :options="['iOS', 'Android', 'Web']" default-value="Android" name="segmented1" @change="onChange" />
    </div>
    <div class="wrapper">
      <Segmented vertical :options="['iOS', 'Android', 'Web']" name="segmented2" @change="onChange" />
    </div>
    <div class="wrapper">
      <Segmented :options="[13333333333, 157110000, 12110086]" @change="onChange" />
    </div>
    <div class="wrapper">
      <Segmented :options="['iOS', 'Android', 'Web']" disabled />
    </div>
    <div class="wrapper">
      <Segmented :options="['iOS', { label: 'Android', value: 'Android', disabled: true }, 'Web']" />
    </div>
  </div>
</template>
