<script setup lang="ts">
import { reactive, ref, useTemplateRef } from 'vue'
import TreeSelect from '../src'
import { createNodes } from './parts/data'
import './assets/index.less'

const value = ref<string>()
const disabled = ref(false)
const treeData = reactive(createNodes(3, 3))
treeData[1].disabled = true

const select = useTemplateRef<any>('select')

function rename() {
  treeData[0].title = `${treeData[0].title}!`
}
</script>

<template>
  <p>Value: {{ value }}</p>
  <TreeSelect
    ref="select"
    :value="value"
    show-search
    allow-clear
    placeholder="Please select"
    style="width: 300px"
    :disabled="disabled"
    :tree-data="treeData"
    @change="(next: any) => value = next"
  />
  <p>
    <button type="button" @click="disabled = !disabled">
      Toggle disabled
    </button>
    <button type="button" @click="rename">
      Rename the first node
    </button>
    <button type="button" @click="select.focus()">
      Focus
    </button>
  </p>
</template>
