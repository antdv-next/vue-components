<script setup lang="ts">
import Segmented from '../../src'

defineProps<{ show: boolean, value: string }>()
</script>

<template>
  <Segmented v-if="show" :value="value" :options="['a', 'b', 'c']" />
</template>
