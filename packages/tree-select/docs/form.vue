<script setup lang="ts">
import { ref } from 'vue'
import TreeSelect from '../src'
import { gData } from './utils/dataUtil'
import './assets/index.less'

const value = ref<string[]>(['0-0-0-value'])
const error = ref<string>('')

function validate() {
  if (!value.value?.length) {
    error.value = 'tree-select 需要必填'
    return false
  }
  error.value = ''
  return true
}

function onSubmit(e: Event) {
  e.preventDefault()
  if (!validate()) {
    return
  }
  console.log('Submit:', value.value)
}

function onReset() {
  value.value = []
  error.value = ''
}

function onChange(val: any) {
  value.value = val
  if (error.value) {
    validate()
  }
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>validity (simple form)</h2>

    <form @submit="onSubmit">
      <TreeSelect
        :style="{ width: '300px' }"
        multiple
        tree-checkable
        :tree-data="gData"
        :value="value"
        @change="onChange"
      />

      <p v-if="error" :style="{ color: 'red', marginTop: '10px' }">
        {{ error }}
      </p>

      <div :style="{ marginTop: '10px' }">
        <button type="button" @click="onReset">
          reset
        </button>&nbsp;<input type="submit" value="submit">
      </div>
    </form>
  </div>
</template>
