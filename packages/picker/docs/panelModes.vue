<script setup lang="ts">
import type { PickerMode } from '../src'
import dayjs from 'dayjs'
import { ref } from 'vue'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'
import PickerPanel from '../src/PickerPanel'

const pickers: PickerMode[] = ['date', 'week', 'month', 'quarter', 'year']
const picker = ref<PickerMode>('date')
const value = ref(dayjs('2026-09-10'))
const mode = ref('')
</script>

<template>
  <p>
    <button v-for="item in pickers" :key="item" type="button" :class="`to-${item}`" @click="picker = item">
      {{ item }}
    </button>
  </p>
  <PickerPanel
    :key="picker"
    :generate-config="generateConfig"
    :locale="enUS"
    :picker="picker"
    :value="value"
    :on-change="(date: any) => value = date"
    :on-panel-change="(_: any, next: string) => mode = next"
  />
  <p class="log">
    {{ value.format('YYYY-MM-DD') }} {{ mode }}
  </p>
</template>
