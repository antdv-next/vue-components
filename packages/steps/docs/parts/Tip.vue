<script setup lang="ts">
import { shallowRef } from 'vue'

defineProps<{ tip: string }>()

const open = shallowRef(false)
</script>

<template>
  <span class="tip-target" style="position: relative; display: inline-flex" @mouseenter="open = true" @mouseleave="open = false">
    <slot />
    <small v-if="open" class="tip" style="position: absolute; top: 100%; white-space: nowrap">{{ tip }}</small>
  </span>
</template>
