<script setup lang="ts">
import type { PathRegisterContextProps } from './PathContext'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { useMeasureProvider } from './PathContext'

defineOptions({ name: 'MeasureProvider', inheritAttrs: false })

const props = defineProps<{
  registerPath: PathRegisterContextProps['registerPath']
  unregisterPath: PathRegisterContextProps['unregisterPath']
  /** The Virtual DOM passes them here: a slot would not tell when they are other ones. */
  nodes?: any[]
}>()

const renderNode = useRenderNode()

useMeasureProvider(props)
</script>

<template>
  <component :is="renderNode(nodes)" v-if="nodes" />
  <slot v-else />
</template>
