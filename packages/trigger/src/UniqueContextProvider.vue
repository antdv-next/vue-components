<script setup lang="ts">
import type { UniqueContextProps } from './context'
import { useUniqueContextProvider } from './context'

const props = defineProps<UniqueContextProps>()

useUniqueContextProvider(props)
</script>

<template>
  <slot />
</template>
