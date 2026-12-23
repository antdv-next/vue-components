<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Select from '../src'
import ArrowIcon from './parts/ArrowIcon.vue'
import './assets/index.less'

const options: any[] = []
for (let i = 10; i < 100000; i += 1) {
  options.push({
    key: i.toString(36) + i,
    value: i.toString(36) + i,
    disabled: i === 10,
    title: `中文${i}`,
    label: `中文${i}`,
  })
}

const useAnim = ref(false)
const loading = ref(false)
const value = ref<string[]>(['a10'])
const searchValue = ref('')
const suffixIcon = ref<any>(null)

function onChange(val: string[], options: any) {
  console.log('onChange', val, options)
  value.value = val
}

function onSelect(...args: any[]) {
  console.log('onSelect', args)
}

function onDeselect(...args: any[]) {
  console.log('onDeselect', args)
}

function onFocus() {
  console.log('focus')
}

function onBlur(v: any) {
  console.log('blur', v)
}

function toggleAnim(e: Event) {
  useAnim.value = (e.target as HTMLInputElement).checked
}

function toggleArrow(e: Event) {
  suffixIcon.value = (e.target as HTMLInputElement).checked ? () => createNode(ArrowIcon) : null
}

function toggleLoading(e: Event) {
  loading.value = (e.target as HTMLInputElement).checked
}

function setSearchValue(val: string) {
  searchValue.value = val
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>multiple select（scroll the menu）</h2>

    <p>
      <label>
        anim<input :checked="useAnim" type="checkbox" @change="toggleAnim">
      </label>
    </p>
    <p>
      <label>
        showArrow<input :checked="!!suffixIcon" type="checkbox" @change="toggleArrow">
      </label>
    </p>
    <p>
      <label>
        loading<input :checked="loading" type="checkbox" @change="toggleLoading">
      </label>
    </p>

    <div :style="{ width: '100%' }">
      <Select
        auto-focus
        :value="value"
        :animation="useAnim ? 'slide-up' : undefined"
        :style="{ width: '100%' }"
        mode="multiple"
        :loading="loading"
        :suffix="suffixIcon"
        allow-clear
        option-filter-prop="label"
        option-label-prop="label"
        placeholder="please select"
        :token-separators="[' ', ',']"
        :options="options"
        @select="onSelect"
        @deselect="onDeselect"
        @change="onChange"
        @focus="onFocus"
        @blur="onBlur"
      />
    </div>

    <h2>multiple select with autoClearSearchValue = false</h2>
    <div :style="{ width: '300px' }">
      <Select
        :value="value"
        :style="{ width: '500px' }"
        mode="multiple"
        :auto-clear-search-value="false"
        show-search
        :search-value="searchValue"
        option-filter-prop="label"
        option-label-prop="label"
        placeholder="please select"
        :token-separators="[' ', ',']"
        :options="options"
        @search="setSearchValue"
        @select="onSelect"
        @deselect="onDeselect"
        @change="onChange"
        @focus="onFocus"
        @blur="onBlur"
      />
    </div>
  </div>
</template>
