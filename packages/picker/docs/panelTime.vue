<script setup lang="ts">
import dayjs from 'dayjs'
import { ref, shallowRef } from 'vue'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'
import PickerPanel from '../src/PickerPanel'

const value = shallowRef(dayjs('2026-09-10 13:30:05'))
const use12Hours = ref(false)
</script>

<template>
  <label><input v-model="use12Hours" type="checkbox" class="meridiem"> 12 hours</label>
  <PickerPanel
    :generate-config="generateConfig"
    :locale="enUS"
    picker="date"
    :show-time="{ use12Hours, minuteStep: 5, changeOnScroll: true }"
    :value="value"
    :on-change="(date: any) => value = date"
  />
  <p class="log">
    {{ value.format('YYYY-MM-DD HH:mm:ss') }}
  </p>
</template>
