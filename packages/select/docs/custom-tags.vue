<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Select from '../src'
import ColorTag from './parts/ColorTag.vue'
import './assets/index.less'

const options = [
  { value: 'gold', label: 'Gold' },
  { value: 'cyan', label: 'Cyan' },
  { value: 'green', label: 'Green' },
  { value: 'lime', label: 'Lime' },
  { value: 'magenta', label: 'Magenta' },
]

const value = ref<string[]>(['gold', 'cyan'])

const tagColors: Record<string, string> = {
  gold: '#f5a623',
  cyan: '#13c2c2',
  green: '#52c41a',
  lime: '#a0d911',
  magenta: '#eb2f96',
}

function tagRender(props: {
  label: any
  value: string
  closable: boolean
  onClose: () => void
}) {
  return createNode(ColorTag, () => ({
    label: props.label,
    color: tagColors[props.value] || '#999',
    closable: props.closable,
    onClose: props.onClose,
  }))
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>Custom Tags Demo</h2>

    <Select
      mode="multiple"
      :value="value"
      :style="{ width: '400px' }"
      placeholder="Select colors"
      :tag-render="tagRender"
      :options="options"
      @change="value = $event"
    />
  </div>
</template>
