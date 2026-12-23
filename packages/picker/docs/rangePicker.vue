<script setup lang="ts">
import dayjs from 'dayjs'
import { ref } from 'vue'
import { RangePicker } from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

const showTime = ref(false)
const rtl = ref(false)
const log = ref('')

const presets: any[] = [
  { label: 'One week', value: [dayjs('2026-09-07'), dayjs('2026-09-13')] },
  { label: 'September', value: () => [dayjs('2026-09-01'), dayjs('2026-09-30')] },
]
</script>

<template>
  <p>
    <label><input v-model="showTime" type="checkbox" class="time"> showTime</label>
    <label><input v-model="rtl" type="checkbox" class="rtl"> rtl</label>
  </p>
  <RangePicker
    :key="`${showTime}`"
    :generate-config="generateConfig"
    :locale="enUS"
    :show-time="showTime"
    :direction="rtl ? 'rtl' : 'ltr'"
    :presets="presets"
    :placeholder="['Start', 'End']"
    :default-picker-value="[dayjs('2026-09-10'), dayjs('2026-09-10')]"
    :render-extra-footer="mode => `extra footer of ${mode}`"
    :on-change="(_, texts) => { log = `${texts}` }"
  />
  <p class="log">
    {{ log }}
  </p>
</template>
