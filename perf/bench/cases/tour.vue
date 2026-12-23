<script setup lang="ts">
import Tour from '@v-c/tour'

defineProps<{ rows: boolean[] }>()

const steps = [{ title: 'one', description: 'first' }, { title: 'two', description: 'second' }]
</script>

<template>
  <Tour
    v-for="(on, i) in rows"
    :key="i"
    :get-popup-container="false"
    :steps="steps"
    :current="on ? 1 : 0"
    open
  />
</template>
