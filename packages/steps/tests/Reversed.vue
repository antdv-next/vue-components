<script setup lang="ts">
import { toRef } from 'vue'
import { useUnstableProvider } from '../src/UnstableContext'

const props = defineProps<{ reverse: boolean }>()
useUnstableProvider({ railFollowPrevStatus: toRef(props, 'reverse') })
</script>

<template>
  <slot />
</template>
