<script setup lang="ts">
import type { SegmentedValue } from '../src'
import { shallowRef } from 'vue'
import Segmented from '../src'

const value = shallowRef<SegmentedValue>('Web3')
const options = ['iOS', 'Android', 'Web3']
const onChange = (next: SegmentedValue) => value.value = next
</script>

<template>
  <div class="wrapper">
    <Segmented name="controlled1" :options="options" :value="value" @change="onChange" />
    &nbsp;&nbsp;
    <Segmented name="controlled2" :options="options" :value="value" @change="onChange" />
  </div>
  <p>The value of this one never changes:</p>
  <Segmented name="fixed" :options="options" value="iOS" />
</template>
