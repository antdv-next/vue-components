<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Select from '../src/index'
import RedText from './parts/RedText.vue'
import './assets/index.less'
import './single.less'

const options = [
  { value: null, label: '不选择' },
  { value: '01', text: 'jack', title: 'jack', label: () => createNode(RedText, () => ({ text: 'jack' })) },
  { value: '11', text: 'lucy', label: 'lucy' },
  { value: '21', disabled: true, text: 'disabled', label: 'disabled' },
  {
    value: '31',
    text: 'yiminghe',
    class: 'test-option',
    style: { background: 'yellow' },
    label: 'yiminghe',
  },
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => ({ value: String(i), text: String(i), label: `${i}-text` })),
]

const rtlOptions = [
  { value: '1', label: '1' },
  { value: '2', label: '2' },
]

const destroy = ref(false)
const value = ref<string | null>('9')

function onChange(val: string | null) {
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

function onSearch(val: string) {
  console.log('Search:', val)
}

function onPopupScroll() {
  console.log('Scroll!')
}
</script>

<template>
  <div v-if="!destroy" :style="{ margin: '20px' }">
    <div
      :style="{ height: '150px', background: 'rgba(0, 255, 0, 0.1)' }"
      @mousedown.prevent
    >
      Prevent Default
    </div>

    <h2>Single Select</h2>

    <div>
      <Select
        id="my-select"
        auto-focus
        :value="value"
        placeholder="placeholder"
        show-search
        allow-clear
        option-filter-prop="text"
        :options="options"
        @blur="onBlur"
        @focus="onFocus"
        @search="onSearch"
        @change="onChange"
        @popup-scroll="onPopupScroll"
      />
    </div>

    <h2>native select</h2>
    <select
      :value="value ?? ''"
      :style="{ width: '500px' }"
      @change="onChange(($event.target as HTMLSelectElement).value)"
    >
      <option value="01">
        jack
      </option>
      <option value="11">
        lucy
      </option>
      <option value="21" disabled>
        disabled
      </option>
      <option value="31">
        yiminghe
      </option>
      <option v-for="i in [1, 2, 3, 4, 5, 6, 7, 8, 9]" :key="i" :value="i">
        {{ i }}
      </option>
    </select>

    <h2>RTL Select</h2>

    <div :style="{ width: '300px' }">
      <Select
        id="my-select-rtl"
        placeholder="rtl"
        direction="rtl"
        :popup-match-select-width="300"
        :popup-style="{ minWidth: '300px' }"
        :style="{ width: '500px' }"
        :options="rtlOptions"
      />
    </div>

    <p>
      <button type="button" @click="onDestroy">
        destroy
      </button>
    </p>
  </div>
</template>
