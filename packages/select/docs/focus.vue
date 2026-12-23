<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import Select from '../src'
import './assets/index.less'

const options = [
  { value: 'jack', label: 'Jack' },
  { value: 'lucy', label: 'Lucy' },
  { value: 'tom', label: 'Tom' },
]

const selectRef = useTemplateRef('selectRef')
const value = ref<string>()

function focusSelect() {
  selectRef.value?.focus()
}

function blurSelect() {
  selectRef.value?.blur()
}

function onFocus() {
  console.log('focused')
}

function onBlur() {
  console.log('blurred')
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>Focus Demo</h2>

    <p>
      <button type="button" @click="focusSelect">
        Focus Select
      </button>
      <button type="button" @click="blurSelect">
        Blur Select
      </button>
    </p>

    <Select
      ref="selectRef"
      :value="value"
      :style="{ width: '300px' }"
      placeholder="Select a value"
      :options="options"
      @change="value = $event"
      @focus="onFocus"
      @blur="onBlur"
    />
  </div>
</template>
