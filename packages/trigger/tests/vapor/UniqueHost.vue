<script setup lang="ts">
import Trigger, { UniqueProvider } from '../../src'
import Counter from './Counter.vue'

defineProps<{ keys: string[], suffix: string }>()
</script>

<template>
  <UniqueProvider>
    <Trigger v-for="key in keys" :key="key" unique action="hover" :mouse-leave-delay="0.1">
      <button :class="key" />
      <template #popup>
        <Counter :label="key + suffix" />
      </template>
    </Trigger>
  </UniqueProvider>
</template>
