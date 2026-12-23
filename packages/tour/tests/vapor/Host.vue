<script setup lang="ts">
import type { TourProps } from '../../src'
import { ref } from 'vue'
import Tour from '../../src'
import Panel from './Panel.vue'

defineProps<{
  options: TourProps
  /** Fills the `panel` slot */
  slotted?: boolean
  gone?: boolean
  onGone?: () => void
}>()

const target = ref<HTMLElement>()
</script>

<template>
  <button ref="target" class="target" />
  <Tour v-if="!gone" v-bind="{ ...options, steps: options.steps?.map(step => ({ target: () => target, ...step })) }">
    <template v-if="slotted" #panel="panel">
      <Panel :panel="panel" @gone="onGone" />
    </template>
  </Tour>
</template>
