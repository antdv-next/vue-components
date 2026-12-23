<script setup lang="ts">
import type { ExtraContentProps, TabBarExtraMap } from '../interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed, isVNode, shallowRef } from 'vue'

const props = defineProps<ExtraContentProps>()

const renderNode = useRenderNode()
const extraContentRef = shallowRef<HTMLDivElement>()

const content = computed(() => {
  const { extra, position } = props
  if (!extra)
    return null

  // A `Node` is only given in Vapor, which never runs on a server
  const isMap = typeof extra === 'object' && !isVNode(extra) && !(typeof Node === 'function' && extra instanceof Node)
  const assertExtra = (isMap ? extra : { right: extra }) as TabBarExtraMap
  return position === 'right' ? assertExtra.right : assertExtra.left
})

defineExpose({
  extraContentRef,
})
</script>

<template>
  <div v-if="extra !== undefined" ref="extraContentRef" :class="`${prefixCls}-extra-content`">
    <component :is="renderNode(content)" />
  </div>
</template>
