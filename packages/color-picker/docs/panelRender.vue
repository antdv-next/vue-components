<script setup lang="ts">
import type { Color } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import ColorPicker from '../src'
import PanelNote from './parts/PanelNote.vue'

const value = ref<string>('#163cff')
const custom = ref(true)

// A list instead of a vnode around the panel, which Vapor cannot do
function panelRender(panel: any): any {
  return [
    createNode(PanelNote, () => ({ text: 'Rendered by panelRender' })),
    panel,
    createNode(PanelNote, () => ({ text: `Current value: ${value.value}` })),
  ]
}
</script>

<template>
  <div style="width: 260px;">
    <label><input v-model="custom" type="checkbox"> panelRender</label>
    <ColorPicker
      v-model:value="value"
      :value-format="(color: Color) => color.toHexString()"
      :panel-render="custom ? panelRender : undefined"
    />
  </div>
</template>
