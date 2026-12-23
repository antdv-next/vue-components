<script setup lang="ts">
import { reactive, ref } from 'vue'
import Cascader from '../src'
import './assets/index.less'

const value = ref<string[]>()
const options = reactive<any[]>([
  { value: 'a', label: 'Two levels', isLeaf: false },
  { value: 'b', label: 'Nothing in it', isLeaf: false },
  { value: 'c', label: 'A leaf' },
])

function loadData(path: any[]) {
  const target = path[path.length - 1]
  // It is called for every click on an option that is not a leaf
  if (target.children) {
    return
  }
  setTimeout(() => {
    if (target.value === 'b') {
      target.isLeaf = true
      return
    }
    target.children = [1, 2].map(i => ({ value: `${target.value}${i}`, label: `${target.label} ${i}`, isLeaf: path.length > 1 }))
  }, 800)
}
</script>

<template>
  <p>
    <Cascader
      :value="value"
      :options="options"
      :load-data="loadData"
      loading-icon="…"
      change-on-select
      :style="{ width: '320px' }"
      @change="(next: any) => value = next"
    />
  </p>
  <p>value: {{ value }}</p>
</template>
