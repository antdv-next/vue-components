<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { computed, ref } from 'vue'
import Select from '../src'
import AddItem from './parts/AddItem.vue'
import './assets/index.less'

const value = ref<string>()
const items = ref(['jack', 'lucy', 'tom'])
const newItem = ref('')

const options = computed(() => items.value.map(item => ({ value: item, label: item })))

function addItem() {
  if (newItem.value && !items.value.includes(newItem.value)) {
    items.value = [...items.value, newItem.value]
    newItem.value = ''
  }
}

function popupRender(menu: any) {
  return createNode(AddItem, () => ({
    'modelValue': newItem.value,
    'onUpdate:modelValue': (text: string) => newItem.value = text,
    'onAdd': addItem,
  }), { default: () => menu })
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>Popup Render Demo</h2>

    <Select
      :value="value"
      :style="{ width: '300px' }"
      placeholder="Select or add item"
      :popup-render="popupRender"
      :options="options"
      @change="value = $event"
    />
  </div>
</template>
