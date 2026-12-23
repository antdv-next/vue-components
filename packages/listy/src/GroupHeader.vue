<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { Group } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'

// ============================== Types ===============================
export interface GroupHeaderProps {
  group: Group
  groupKey: any
  groupItems: any[]
  prefixCls: string
  fixed?: boolean
  sticky?: boolean
  className?: string
  style?: CSSProperties
}

const props = withDefaults(defineProps<GroupHeaderProps>(), {
  fixed: undefined,
  sticky: undefined,
})

const renderNode = useRenderNode()

function renderTitle() {
  return props.group.title(props.groupKey, props.groupItems)
}
</script>

<template>
  <div
    :class="[
      `${prefixCls}-group-header`,
      {
        [`${prefixCls}-group-header-sticky`]: sticky,
        [`${prefixCls}-group-header-fixed`]: fixed,
      },
      className,
    ]"
    :style="style"
  >
    <component :is="renderNode(renderTitle)" />
  </div>
</template>
