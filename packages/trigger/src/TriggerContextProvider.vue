<script setup lang="ts">
import type { TriggerContextProps } from './context'
import { computed } from 'vue'
import { useTriggerContextProvider } from './context'

const props = defineProps<TriggerContextProps>()

useTriggerContextProvider(computed(() => props))
</script>

<template>
  <slot />
</template>
