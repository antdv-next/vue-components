<script setup lang="ts">
import type { Moment } from 'moment'
import createNode from '@v-c/util/dist/createNode'
import { shallowRef } from 'vue'
import momentGenerateConfig from '../src/generate/moment'
import { Picker, PickerPanel } from '../src/index'
import zhCN from '../src/locale/zh_CN'
import BorderCell from './parts/BorderCell.vue'

function dateRender(date: Moment, today: Moment) {
  return createNode(BorderCell, () => ({
    text: date.date(),
    width: '80px',
    height: '80px',
    color: date.isSame(today, 'date') ? 'blue' : '#CCC',
  }))
}

const value = shallowRef()
const disabledProps = {
  disabledDate: (date: Moment) => date.date() === 10,
  onSelect: (d: Moment) => {
    value.value = d
    console.log('Select:', d.format('YYYY-MM-DD'))
  },
  onChange: (d: Moment) => {
    console.log('Change:', d.format('YYYY-MM-DD'))
  },
}
</script>

<template>
  <div style="display: flex; flex-wrap: wrap">
    <div>
      <PickerPanel
        :locale="zhCN"
        :generate-config="momentGenerateConfig"
        :date-render="dateRender"
        v-bind="disabledProps"
        :value="value"
      />
    </div>
    <div>
      <Picker
        :locale="zhCN"
        :generate-config="momentGenerateConfig"
        :date-render="dateRender"
        v-bind="disabledProps"
      />
    </div>
  </div>
</template>

<style src="../assets/index.less"></style>

<style src="./calendar.less"></style>
