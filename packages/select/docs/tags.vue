<script setup lang="ts">
import { ref } from 'vue'
import Select from '../src'
import './assets/index.less'

const options: any[] = []
for (let i = 10; i < 36; i += 1) {
  options.push({
    key: i.toString(36) + i,
    value: i.toString(36) + i,
    label: i.toString(36) + i,
  })
}

const disabled = ref(false)
const value = ref<string[]>([
  'name1',
  'name2',
  'name3',
  'name4',
  'name5',
  'a10',
  'b11',
  'c12',
  'd13',
])
const maxTagCount = ref<number | 'responsive'>('responsive')

function toggleMaxTagCount(count: number | 'responsive' | null) {
  maxTagCount.value = count as any
}

function onChange(val: string[], option: any) {
  console.log('change:', val, option)
  value.value = val
}

function onSelect(val: any, option: any) {
  console.log('selected', val, option)
}

function onDeselect(val: any, option: any) {
  console.log('deselected', val, option)
}

function onFocus() {
  console.log('focus')
}

function onBlur() {
  console.log('blur')
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>tags select（scroll the menu）</h2>

    <div>
      <Select
        placeholder="placeholder"
        mode="tags"
        :style="{ width: '400px' }"
        :disabled="disabled"
        :max-tag-count="maxTagCount"
        :max-tag-text-length="10"
        :value="value"
        :token-separators="[' ', ',', '\n']"
        :options="options"
        @change="onChange"
        @select="onSelect"
        @deselect="onDeselect"
        @focus="onFocus"
        @blur="onBlur"
      />
    </div>

    <p>
      <button type="button" @click="disabled = !disabled">
        toggle disabled
      </button>
      <button type="button" @click="toggleMaxTagCount(0)">
        toggle maxTagCount (0)
      </button>
      <button type="button" @click="toggleMaxTagCount(1)">
        toggle maxTagCount (1)
      </button>
      <button type="button" @click="toggleMaxTagCount(null)">
        toggle maxTagCount (null)
      </button>
      <button type="button" @click="toggleMaxTagCount('responsive')">
        toggle maxTagCount (responsive)
      </button>
    </p>

    <h2>tags select with open = false</h2>
    <div>
      <Select
        placeholder="placeholder"
        mode="tags"
        :style="{ width: '500px' }"
        :disabled="disabled"
        :max-tag-count="maxTagCount"
        :max-tag-text-length="10"
        :value="value"
        :token-separators="[' ', ',']"
        :open="false"
        :options="options"
        @change="onChange"
        @select="onSelect"
        @deselect="onDeselect"
        @focus="onFocus"
        @blur="onBlur"
      />
    </div>
  </div>
</template>
