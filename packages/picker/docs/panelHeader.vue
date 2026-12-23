<script setup lang="ts">
import dayjs from 'dayjs'
import { ref } from 'vue'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'
import zhCN from '../src/locale/zh_CN'
import PickerPanel from '../src/PickerPanel'

const hideHeader = ref(false)
const chinese = ref(false)
</script>

<template>
  <label><input v-model="hideHeader" type="checkbox" class="hide"> hideHeader</label>
  <label><input v-model="chinese" type="checkbox" class="chinese"> zh_CN</label>
  <PickerPanel
    :generate-config="generateConfig"
    :locale="chinese ? zhCN : enUS"
    :hide-header="hideHeader"
    prev-icon="prev"
    next-icon="next"
    :super-prev-icon="null"
    :class-names="{ header: 'my-header', item: 'my-item' }"
    :styles="{ body: { background: '#f6ffed' } }"
    :default-picker-value="dayjs('2026-09-10')"
  />
</template>
