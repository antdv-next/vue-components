<script setup lang="ts">
import { shallowRef } from 'vue'

// The thumb looks for the class of the items, so the wrapper must not get it too
defineOptions({ inheritAttrs: false })
defineProps<{ tip: string }>()

const open = shallowRef(false)
</script>

<template>
  <span style="display: inline-flex" @mouseenter="open = true" @mouseleave="open = false">
    <slot />
    <small v-if="open" class="tip">{{ tip }}</small>
  </span>
</template>
