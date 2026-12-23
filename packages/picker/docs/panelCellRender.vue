<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import dayjs from 'dayjs'
import { ref } from 'vue'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'
import PickerPanel from '../src/PickerPanel'
import CellNote from './parts/CellNote.vue'

const custom = ref(true)

function cellRender(date: any, info: any) {
  if (info.type !== 'date')
    return info.originNode
  return date.date() % 5 ? date.format('DD') : createNode(CellNote, () => ({ day: date.date() }))
}
</script>

<template>
  <label><input v-model="custom" type="checkbox" class="custom"> cellRender</label>
  <PickerPanel
    :generate-config="generateConfig"
    :locale="enUS"
    :default-value="dayjs('2026-09-10')"
    :cell-render="custom ? cellRender : undefined"
  />
</template>
