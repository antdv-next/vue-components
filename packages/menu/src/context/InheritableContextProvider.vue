<script setup lang="ts">
import { useInheritableContextProvider } from './MenuContext'

defineOptions({ name: 'InheritableContextProvider', inheritAttrs: false })

const props = defineProps<{ overflowDisabled?: boolean }>()

useInheritableContextProvider(() => ({ overflowDisabled: props.overflowDisabled }))
</script>

<template>
  <slot />
</template>
