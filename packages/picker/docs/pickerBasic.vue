<script setup lang="ts">
import type { PickerMode } from '../src'
import dayjs from 'dayjs'
import { ref } from 'vue'
import Picker from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

const pickers: PickerMode[] = ['date', 'week', 'month', 'quarter', 'year', 'time']
const picker = ref<PickerMode>('date')
const value = ref<any>(dayjs('2026-09-10 01:02:03'))
const disabled = ref(false)
const log = ref('')
</script>

<template>
  <p>
    <button v-for="item in pickers" :key="item" type="button" :class="`to-${item}`" @click="picker = item">
      {{ item }}
    </button>
    <label><input v-model="disabled" type="checkbox" class="disabled"> disabled</label>
  </p>
  <Picker
    :key="picker"
    :value="value"
    :generate-config="generateConfig"
    :locale="enUS"
    :picker="picker"
    :disabled="disabled"
    placeholder="Pick one"
    prefix="at"
    suffix="v"
    :on-change="(date, text) => { value = date; log = `${text}` }"
  />
  <p class="log">
    {{ log }}
  </p>
</template>
