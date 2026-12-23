<script setup lang="ts">
import { ref } from 'vue'
import InputNumber from '../src'
import './assets/index.less'

const placeholder = ref('place')

function onChange(val: any) {
  console.warn('onChange:', val, typeof val)
}

function handleChange() {
  placeholder.value = placeholder.value === 'place' ? 'holder' : 'place'
}
</script>

<template>
  <div style="margin: 10px">
    <h3>Controlled</h3>
    <InputNumber :placeholder="placeholder" style="width: 100px" @change="onChange" />
    <p>
      <button type="button" @click="handleChange">
        toggle
      </button>
    </p>
  </div>
</template>
