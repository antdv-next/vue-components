<script setup lang="ts">
import { ref } from 'vue'
import { Panel } from '../src'
import { getOptions } from './parts/options'
import './assets/index.less'

const options = ref(getOptions())
const single = ref<string[]>(['zj', 'ningbo'])
const several = ref<string[][]>([])
</script>

<template>
  <button type="button" @click="options = options.length ? [] : getOptions()">
    options: {{ options.length }}
  </button>
  <p>
    <Panel :value="single" :options="options" expand-trigger="hover" @change="(next: any) => single = next" />
  </p>
  <p>value: {{ single }}</p>
  <p>
    <Panel checkable :value="several" :options="options" not-found-content="Nothing" @change="next => several = next" />
  </p>
  <p>value: {{ several }}</p>
</template>
