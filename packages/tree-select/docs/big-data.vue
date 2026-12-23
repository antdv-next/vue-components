<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import TreeSelect, { SHOW_PARENT } from '../src'
import Placeholder from './parts/Placeholder.vue'
import Gen from './utils/big-data-generator.vue'
import './assets/index.less'

const gData = ref<any[]>([])
const gData1 = ref<any[]>([])

const value = ref<string[]>([])
const value1 = ref<any[]>([])

function onGen(data: any[]) {
  gData.value = data
  gData1.value = [...data]
  value.value = ['0-0-0-value']
  value1.value = [
    { value: '0-0-value', label: '0-0-label', halfChecked: true },
    { value: '0-0-0-value', label: '0-0-0-label' },
  ]
}

function onChange(nextValue: string[]) {
  console.log('onChange', nextValue)
  value.value = nextValue
}

function onChangeStrictly(nextValue: any[]) {
  console.log('onChangeStrictly', nextValue)
  const ind = Number.parseInt(`${Math.random() * 3}`, 10)
  const draft = Array.isArray(nextValue) ? [...nextValue] : []
  draft.push({
    value: `0-0-0-${ind}-value`,
    label: `0-0-0-${ind}-label`,
    halfChecked: true,
  })
  value1.value = draft
}

const renderPlaceholder = () => createNode(Placeholder)
</script>

<template>
  <div :style="{ padding: '0 20px' }">
    <Gen @gen="onGen" />

    <div :style="{ display: 'flex' }">
      <div :style="{ marginRight: '20px' }">
        <h3>normal check</h3>
        <TreeSelect
          :style="{ width: '300px' }"
          :tree-data="gData"
          tree-line
          :value="value"
          :placeholder="renderPlaceholder"
          tree-checkable
          :show-checked-strategy="SHOW_PARENT"
          @change="onChange"
        />
      </div>

      <div>
        <h3>checkStrictly</h3>
        <TreeSelect
          :style="{ width: '300px' }"
          :tree-data="gData1"
          tree-line
          :value="value1"
          :placeholder="renderPlaceholder"
          tree-checkable
          tree-check-strictly
          :show-checked-strategy="SHOW_PARENT"
          @change="onChangeStrictly"
        />
      </div>
    </div>
  </div>
</template>
