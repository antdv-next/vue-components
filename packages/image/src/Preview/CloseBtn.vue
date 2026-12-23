<script setup lang="ts">
import type { CloseBtnProps } from '../interface'
import { clsx } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'

defineOptions({ name: 'ImagePreviewCloseBtn' })

withDefaults(defineProps<CloseBtnProps>(), {
  icon: undefined,
})

const renderNode = useRenderNode()
</script>

<template>
  <button :class="clsx(`${prefixCls}-close`, className)" :style="style" type="button" @click="onClick">
    <component :is="renderNode(icon)" />
  </button>
</template>
