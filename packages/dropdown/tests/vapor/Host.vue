<script setup lang="ts">
import type { DropdownProps } from '../../src'
import { shallowRef } from 'vue'
import Dropdown from '../../src'
import Field from './Field.vue'
import Panel from './Panel.vue'

defineProps<{
  options: DropdownProps
  target?: 'button' | 'link' | 'component'
  /** Fills the `overlay` slot */
  text?: string
  gone?: boolean
  onFocused?: (options?: FocusOptions) => void
  onGone?: () => void
  onClick?: () => void
}>()

const dropdown = shallowRef()
defineExpose({ dropdown })
</script>

<template>
  <template v-if="gone" />
  <Dropdown v-else ref="dropdown" v-bind="options" @click="onClick?.()">
    <Field v-if="target === 'component'" class="target" />
    <a v-else-if="target === 'link'" class="target" href="#">link</a>
    <button v-else class="target">
      button
    </button>
    <template v-if="text !== undefined" #overlay>
      <Panel :label="text" @focused="onFocused" @gone="onGone" />
    </template>
  </Dropdown>
</template>
