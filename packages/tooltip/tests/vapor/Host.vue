<script setup lang="ts">
import type { TooltipProps } from '../../src'
import { shallowRef } from 'vue'
import Tooltip from '../../src'
import Counter from './Counter.vue'
import Field from './Field.vue'

defineProps<{
  options: TooltipProps
  target?: 'button' | 'other' | 'component'
  description?: string
  /** Fills the `overlay` slot */
  text?: string
  onGone?: () => void
  onClick?: () => void
}>()

const tooltip = shallowRef()
defineExpose({ tooltip })
</script>

<template>
  <Tooltip ref="tooltip" v-bind="options" @click="onClick?.()">
    <template #default="{ open }">
      <Field v-if="target === 'component'" class="target" />
      <i v-else-if="target === 'other'" class="target" aria-describedby="other" />
      <button v-else class="target" :aria-describedby="description" :data-open="open" />
    </template>
    <template v-if="text !== undefined" #overlay>
      <Counter :label="text" @gone="onGone" />
    </template>
  </Tooltip>
</template>
