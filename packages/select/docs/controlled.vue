<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Select from '../src'
import RedText from './parts/RedText.vue'
import './assets/index.less'

const options = [
  { value: '01', text: 'jack', title: 'jack', label: () => createNode(RedText, () => ({ text: 'jack' })) },
  { value: '11', text: 'lucy', label: 'lucy' },
  { value: '21', disabled: true, text: 'disabled', label: 'disabled' },
  { value: '31', text: 'yiminghe', label: 'yiminghe' },
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => ({ value: i, text: String(i), label: `${i}-text` })),
]

const destroy = ref(false)
const value = ref<string | number>(9)
const open = ref(true)

function onChange(e: any) {
  let val
  if (e && e.target) {
    val = e.target.value
  }
  else {
    val = e
  }
  console.log('onChange', val)
  value.value = val
}

function onDestroy() {
  destroy.value = true
}

function onBlur(v: any) {
  console.log('onBlur', v)
}

function onFocus() {
  console.log('onFocus')
}

function onPopupVisibleChange(visible: boolean) {
  open.value = visible
}

function onActive(val: any) {
  console.error('onActive', val)
}
</script>

<template>
  <div v-if="!destroy" :style="{ margin: '20px' }">
    <h2>controlled Select</h2>
    <div :style="{ width: '300px' }">
      <Select
        id="my-select"
        :value="value"
        placeholder="placeholder"
        :list-height="200"
        :style="{ width: '500px' }"
        :open="open"
        option-label-prop="label"
        option-filter-prop="text"
        :options="options"
        @blur="onBlur"
        @focus="onFocus"
        @change="onChange"
        @popup-visible-change="onPopupVisibleChange"
        @active="onActive"
      />
    </div>

    <p>
      <button type="button" @click="onDestroy">
        destroy
      </button>
    </p>
  </div>
</template>
