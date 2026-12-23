<script setup lang="ts">
import type { DialogProps } from '../../src'
import Dialog from '../../src'
import Counter from './Counter.vue'

defineProps<{ options: DialogProps, innerOptions?: DialogProps, text?: string, gone?: boolean, onGone?: () => void }>()
</script>

<template>
  <Dialog v-if="!gone" v-bind="options">
    <Counter :text="text" @gone="onGone?.()" />
    <input class="field">
    <Dialog v-if="innerOptions" v-bind="innerOptions" prefix-cls="inner">
      inner
    </Dialog>
  </Dialog>
</template>
