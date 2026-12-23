<script setup lang="ts">
import type { OnResize } from '@v-c/resize-observer'
import ResizeObserver from '@v-c/resize-observer'
import useSizeRef from './hooks/useSizeRef'

defineOptions({ name: 'OverflowMeasured', inheritAttrs: false })

/**
 * The root of an Overflow or an item while it is measured. Everything else it gets is an
 * attribute of a user for that root, so the names must not be the ones of an attribute.
 */
const props = defineProps<{
  measuredIs?: any
  /** A function ref for the root */
  measuredRef?: (node: any) => void
  measuredDisabled?: boolean
  onMeasured: OnResize
}>()

// Only for a tag: what a ref gets of a component may not lead to its element
const sizeRef = useSizeRef((...args) => props.onMeasured(...args), node => props.measuredRef?.(node))
</script>

<template>
  <component :is="measuredIs ?? 'div'" v-if="typeof (measuredIs ?? 'div') === 'string'" :ref="sizeRef(!measuredDisabled)" v-bind="$attrs">
    <slot />
  </component>
  <ResizeObserver v-else :disabled="measuredDisabled" @resize="onMeasured">
    <component :is="measuredIs" :ref="measuredRef" v-bind="$attrs">
      <slot />
    </component>
  </ResizeObserver>
</template>
