<script setup lang="ts">
import type { VueNode } from '@v-c/util/dist/type'
import type { StepsIcons } from '../icon-render'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'

defineProps<{
  index: number
  status?: string
  /** The name of an icon of the font, or a function that returns something to render. */
  icon?: VueNode
  progressDot?: boolean
  icons?: StepsIcons
}>()

const renderNode = useRenderNode()
</script>

<template>
  <i v-if="icon && typeof icon === 'string'" :class="`vc-steps-icon rcicon rcicon-${icon}`" />
  <span v-else-if="icon" class="vc-steps-icon"><component :is="renderNode(icon)" /></span>
  <span v-else-if="progressDot" class="vc-steps-icon"><span class="vc-steps-icon-dot" /></span>
  <span v-else-if="status === 'finish' && icons?.finish" class="vc-steps-icon"><component :is="icons.finish" /></span>
  <span v-else-if="status === 'error' && icons?.error" class="vc-steps-icon"><component :is="icons.error" /></span>
  <i v-else-if="status === 'finish'" class="vc-steps-icon rcicon rcicon-check" />
  <i v-else-if="status === 'error'" class="vc-steps-icon rcicon rcicon-cross" />
  <span v-else class="vc-steps-icon">{{ index + 1 }}</span>
</template>
