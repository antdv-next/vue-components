<script setup lang="ts">
import { activeVariant, registerVariant } from './variants'

const props = defineProps<{ title?: string }>()

// Only one variant is mounted at a time, as they may open popups or lock scrolling.
const active = registerVariant(props.title ?? 'Default') === activeVariant
</script>

<template>
  <slot v-if="active" />
</template>
