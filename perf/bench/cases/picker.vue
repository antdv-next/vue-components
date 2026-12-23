<script setup lang="ts">
import Picker from '@v-c/picker'
import generateConfig from '@v-c/picker/generate/dayjs'
import enUS from '@v-c/picker/locale/en_US'

defineProps<{ rows: boolean[] }>()

const values = [generateConfig.getFixedDate('2026-09-10'), generateConfig.getFixedDate('2026-09-20')]
</script>

<template>
  <Picker
    v-for="(on, i) in rows"
    :key="i"
    :generate-config="generateConfig"
    :locale="enUS"
    :value="values[on ? 1 : 0]"
  />
</template>
