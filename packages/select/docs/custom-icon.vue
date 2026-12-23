<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Select from '../src'
import ColorIcon from './parts/ColorIcon.vue'
import './assets/index.less'

const options = [
  { value: 'jack', label: 'Jack' },
  { value: 'lucy', label: 'Lucy' },
  { value: 'tom', label: 'Tom' },
]

const value = ref<string>()

const customSuffixIcon = () => createNode(ColorIcon, () => ({ color: 'red', icon: '▼' }))

const customClearIcon = () => createNode(ColorIcon, () => ({ color: 'blue', icon: '✕' }))

const customRemoveIcon = () => createNode(ColorIcon, () => ({ color: 'green', icon: '×' }))

function customMenuItemSelectedIcon({ isSelected }: { isSelected: boolean }) {
  return isSelected
    ? createNode(ColorIcon, () => ({ color: 'orange', icon: '✔' }))
    : null
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>Custom Icon Demo</h2>

    <h3>Custom Suffix Icon</h3>
    <Select
      :value="value"
      :style="{ width: '300px' }"
      placeholder="Custom suffix icon"
      :suffix-icon="customSuffixIcon"
      :options="options"
      @change="value = $event"
    />

    <h3>Custom Clear Icon</h3>
    <Select
      allow-clear
      :style="{ width: '300px' }"
      placeholder="Custom clear icon"
      :clear-icon="customClearIcon"
      default-value="jack"
      :options="options"
    />

    <h3>Custom Remove Icon (Multiple)</h3>
    <Select
      mode="multiple"
      :style="{ width: '300px' }"
      placeholder="Custom remove icon"
      :remove-icon="customRemoveIcon"
      :default-value="['jack', 'lucy']"
      :options="options"
    />

    <h3>Custom Menu Item Selected Icon</h3>
    <Select
      mode="multiple"
      :style="{ width: '300px' }"
      placeholder="Custom selected icon"
      :menu-item-selected-icon="customMenuItemSelectedIcon"
      :default-value="['jack']"
      :options="options"
    />
  </div>
</template>
