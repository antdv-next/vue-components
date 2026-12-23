<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { shallowRef } from 'vue'
import Segmented from '../src'
import Icon from './parts/Icon.vue'

const options = shallowRef<any[]>([
  { value: 'text', label: 'Text', title: 'A title of its own' },
  { value: 'icon', label: () => createNode(Icon), class: 'with-icon' },
  { value: 'fn', label: () => 'From a function' },
])
const add = () => options.value = [...options.value, `Option ${options.value.length + 1}`]
</script>

<template>
  <div class="wrapper">
    <button type="button" @click="add">
      add an option
    </button>
  </div>
  <Segmented
    name="labels"
    :options="options"
    :class-names="{ label: 'custom-label' }"
    :styles="{ label: { fontStyle: 'italic' } }"
  />
</template>
