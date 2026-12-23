<script setup lang="ts">
import { ref } from 'vue'
import Cascader from '../src'
import { getOptions } from './parts/options'
import './assets/index.less'

const options = getOptions()
const value = ref<string[][]>([['zj', 'ningbo'], ['bj']])
const checkStrictly = ref(false)
const showChild = ref(false)
</script>

<template>
  <button type="button" @click="checkStrictly = !checkStrictly">
    checkStrictly: {{ checkStrictly }}
  </button>
  <button type="button" @click="showChild = !showChild">
    show children: {{ showChild }}
  </button>
  <p>
    <Cascader
      checkable
      allow-clear
      show-search
      :value="value"
      :options="options"
      :check-strictly="checkStrictly"
      :show-checked-strategy="showChild ? Cascader.SHOW_CHILD : Cascader.SHOW_PARENT"
      :style="{ width: '320px' }"
      @change="(next: any) => value = next"
    />
  </p>
  <p>value: {{ value }}</p>
</template>
