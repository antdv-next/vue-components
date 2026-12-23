<script setup lang="ts">
import Steps from '@v-c/steps'

defineProps<{ rows: boolean[] }>()

const items = [{ title: 'A' }, { title: 'B' }, { title: 'C' }]
</script>

<template>
  <Steps v-for="(on, i) in rows" :key="i" :items="items" :current="on ? 1 : 0" />
</template>
