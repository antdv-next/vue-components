<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Cascader from '../src'
import OptionLabel from './parts/OptionLabel.vue'
import { getOptions } from './parts/options'
import './assets/index.less'

const fieldNames = { label: 'title', value: 'code', children: 'items' }
const options = getOptions().slice(0, 3).map(function convert({ value, label, children, ...rest }): any {
  return { ...rest, code: value, title: label, items: children?.map(convert) }
})
const value = ref<string[]>(['bj', 'chaoyang'])
const icon = ref('→')
</script>

<template>
  <button type="button" @click="icon = icon === '→' ? '+' : '→'">
    icon
  </button>
  <p>
    <Cascader
      :value="value"
      :options="options"
      :field-names="fieldNames"
      :option-render="(option: any) => createNode(OptionLabel, () => ({ label: option.title }))"
      :display-render="(labels: any) => labels.join(' · ')"
      :expand-icon="() => icon"
      :popup-render="(menu: any) => [menu, 'Below the columns']"
      :style="{ width: '320px' }"
      @change="(next: any) => value = next"
    />
  </p>
</template>
