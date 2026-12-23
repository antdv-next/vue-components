<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { CollapsePanelProps } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { toRaw } from 'vue'

// The content is a prop, so toggling another panel leaves what is mounted here alone.
// It renders the body as well: hydration only removes unexpected nodes inside of an element.
defineOptions({ name: 'PanelBody', inheritAttrs: false })

const props = defineProps<{
  bodyClass?: string
  bodyStyle?: CSSProperties
  content?: CollapsePanelProps['children']
  version?: unknown
}>()

// For what is only read to render, see `Panel.vue`
const rawProps = toRaw(props)
const getProps = () => rawProps
const renderNode = useRenderNode()
</script>

<template>
  <div :class="getProps().bodyClass" :style="getProps().bodyStyle">
    <component :is="renderNode(getProps().content)" />
  </div>
</template>
