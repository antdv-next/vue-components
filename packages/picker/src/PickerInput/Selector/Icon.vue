<script setup lang="ts">
import type { IconProps } from './interface'
import { clsx, isVueRenderable } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { usePickerContext } from '../context'

defineOptions({ name: 'Icon', inheritAttrs: false })

withDefaults(defineProps<IconProps>(), { icon: undefined })

const context = usePickerContext()
const renderNode = useRenderNode()
</script>

<template>
  <span
    v-if="isVueRenderable(icon)"
    v-bind="$attrs"
    :class="clsx(`${context.prefixCls}-suffix`, context.classNames.suffix)"
    :style="context.styles.suffix"
  >
    <component :is="renderNode(icon)" />
  </span>
</template>
