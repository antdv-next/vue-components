<script setup lang="ts">
import { activeVariant, registerVariant, reportNotice } from './variants'

const props = defineProps<{
  title?: string
  /** Why the demo only works in the Virtual DOM. Vapor shows this text, and the `vapor` slot instead of the demo. */
  vdomOnly?: string
}>()
const slots = defineSlots<{ default?: () => any, vapor?: () => any }>()

// Only one variant is mounted at a time, as they may open popups or lock scrolling.
const active = registerVariant(props.title ?? 'Default') === activeVariant
const skipped = active && __VAPOR__ && !!props.vdomOnly
if (skipped)
  reportNotice(`只支持 VDOM：${props.vdomOnly}${slots.vapor ? '。下面是 vapor 的写法，结果相同' : ''}`)
</script>

<template>
  <slot v-if="active && !skipped" />
  <slot v-else-if="active" name="vapor" />
</template>
