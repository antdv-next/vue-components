<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { DisplayValueType } from '../interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { isVNode } from 'vue'

export interface PoliteProps {
  visible: boolean
  values: DisplayValueType[]
}

defineOptions({ name: 'Polite', inheritAttrs: false })

const props = defineProps<PoliteProps>()

const renderNode = useRenderNode()
const emptyNode = null

// Only cut part of values since it's a screen reader
const MAX_COUNT = 50

const hiddenStyle: CSSProperties = { width: 0, height: 0, position: 'absolute', overflow: 'hidden', opacity: 0 }

/** Merge into one string to make screen reader work as expect */
function getText() {
  return props.values
    .slice(0, MAX_COUNT)
    .map(({ label, value }) => (['number', 'string'].includes(typeof label) ? label : ((isVNode(label) || Array.isArray(label)) ? label : value)))
    .join(', ')
}
</script>

<template>
  <span v-if="visible" aria-live="polite" :style="hiddenStyle">
    {{ getText() }}<component :is="renderNode(values.length > MAX_COUNT ? ', ...' : null)" />
  </span>
  <component :is="emptyNode" v-else />
</template>
