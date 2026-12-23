<script setup lang="ts">
import { RangePicker } from '@v-c/picker'
import generateConfig from '@v-c/picker/generate/dayjs'
import enUS from '@v-c/picker/locale/en_US'

defineProps<{ rows: boolean[] }>()

const dates = ['2026-09-10', '2026-09-15', '2026-09-20'].map(generateConfig.getFixedDate)
const values: any[] = [[dates[0], dates[1]], [dates[1], dates[2]]]
</script>

<template>
  <RangePicker
    v-for="(on, i) in rows"
    :key="i"
    :generate-config="generateConfig"
    :locale="enUS"
    :value="values[on ? 1 : 0]"
  />
</template>
