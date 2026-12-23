<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import moment from 'moment'
import { ref } from 'vue'
import { Picker, RangePicker } from '../src'
import momentGenerateConfig from '../src/generate/moment'
import zhCN from '../src/locale/zh_CN'
import PanelWithButton from './parts/PanelWithButton.vue'

const defaultStartValue = moment('2019-09-03 05:02:03')
const defaultEndValue = moment('2019-11-28 01:02:03')
const defaultValue: [typeof defaultStartValue, typeof defaultEndValue] = [
  defaultStartValue,
  defaultEndValue,
]

const customizeNode = ref(false)

function toggle() {
  customizeNode.value = !customizeNode.value
}

function panelRender(node: any) {
  // Read here and not in the slot, so that Vapor runs this again and passes a new `node`
  const slots = customizeNode.value ? undefined : { default: () => node }
  return createNode(PanelWithButton, () => ({ onChange: toggle }), slots)
}
</script>

<template>
  <div>
    {{ String(customizeNode) }}
    <div style="display: flex; flex-wrap: wrap;">
      <div>
        <h3>Picker</h3>
        <Picker
          :generate-config="momentGenerateConfig"
          :locale="zhCN"
          allow-clear
          :default-value="defaultStartValue"
          :panel-render="panelRender"
        />
      </div>
      <div>
        <h3>RangePicker</h3>
        <RangePicker
          :generate-config="momentGenerateConfig"
          :locale="zhCN"
          allow-clear
          :default-value="defaultValue"
          :panel-render="panelRender"
        />
      </div>
    </div>
  </div>
</template>

<style src="../assets/index.less"></style>

<style src="./common.less"></style>
