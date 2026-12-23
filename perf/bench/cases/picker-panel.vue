<script setup lang="ts">
import PickerPanel from '@v-c/picker/dist/PickerPanel'
import generateConfig from '@v-c/picker/generate/dayjs'
import enUS from '@v-c/picker/locale/en_US'

defineProps<{ rows: boolean[] }>()

const pickerValue = generateConfig.getFixedDate('2026-09-01')
const values = [generateConfig.getFixedDate('2026-09-10'), generateConfig.getFixedDate('2026-09-20')]
</script>

<template>
  <PickerPanel
    v-for="(on, i) in rows"
    :key="i"
    :generate-config="generateConfig"
    :locale="enUS"
    :picker-value="pickerValue"
    :value="values[on ? 1 : 0]"
  />
</template>
