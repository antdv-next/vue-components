<script setup lang="ts">
import type { UnstableContextProps } from './context'
import { provide } from 'vue'
import { UnstableContextKey } from './context'

const props = defineProps<{
  value?: UnstableContextProps
}>()

provide(UnstableContextKey, props.value!)
</script>

<template>
  <slot />
</template>
