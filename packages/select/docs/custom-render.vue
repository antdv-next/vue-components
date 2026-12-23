<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Select from '../src'
import TagLabel from './parts/TagLabel.vue'

const colors = ref(['red', 'green'])
const options = ref(['red', 'green', 'blue'].map(value => ({ value, label: value })))
let count = 0

function tagRender({ value, closable, onClose }: any) {
  return createNode(TagLabel, () => ({ color: value, closable, onClose }))
}

function addOption() {
  const value = `hsl(${(count += 50)} 80% 40%)`
  options.value = [...options.value, { value, label: value }]
}
</script>

<template>
  <button type="button" @click="addOption">
    add an option
  </button>
  <p>
    <Select
      mode="multiple"
      :value="colors"
      :options="options"
      :tag-render="tagRender"
      :option-render="(option: any, { index }: any) => [`${index}. `, createNode(TagLabel, () => ({ color: option.value }))]"
      :menu-item-selected-icon="({ isSelected }: any) => isSelected ? '★' : '☆'"
      :popup-render="(menu: any) => [menu, 'Below the list']"
      :style="{ width: '320px' }"
      @change="colors = $event"
    />
  </p>
  <p>
    <Select
      value="red"
      :options="options"
      prefix="color"
      :label-render="({ value }: any) => `the ${value} one`"
      :suffix="({ open }: any) => open ? '▴' : '▾'"
      :style="{ width: '320px' }"
    />
  </p>
</template>
