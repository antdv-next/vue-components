<script setup lang="ts">
import type { DefaultOptionType } from '../../src'
import { reactive, ref, shallowRef } from 'vue'
import Cascader from '../../src'
import Trigger from './Trigger.vue'

const value = ref<any[]>([['zj', 'hangzhou']])
const options = reactive<DefaultOptionType[]>([
  { value: 'zj', label: 'Zhejiang', children: [{ value: 'hangzhou', label: 'Hangzhou' }, { value: 'ningbo', label: 'Ningbo' }] },
  { value: 'fj', label: 'Fujian', isLeaf: false },
])
const trigger = shallowRef<'none' | 'button' | 'component'>('none')
const text = ref('trigger')
const cascader = shallowRef()
const loaded = shallowRef<any[]>([])

function loadData(path: DefaultOptionType[]) {
  loaded.value = path
}

defineExpose({ value, options, trigger, text, cascader, loaded })
</script>

<template>
  <Cascader
    v-if="trigger === 'none'"
    ref="cascader"
    :value="value"
    :options="options"
    checkable
    allow-clear
    :load-data="loadData"
    loading-icon="loading"
    @change="(next: any) => value = next"
  />
  <Cascader v-else ref="cascader" :options="options" data-from="cascader" popup-class-name="triggered">
    <button v-if="trigger === 'button'" type="button" class="raw">
      {{ text }}
    </button>
    <Trigger v-else :text="text" />
  </Cascader>
</template>
