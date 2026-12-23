<script setup lang="ts">
import type { ExpandedRowProps } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed } from 'vue'
import Cell from '../Cell/index.vue'
import { useInjectTableContext } from '../context/TableContext'
import toTag from '../utils/tag'

defineOptions({ name: 'TableExpandedRow' })

const props = withDefaults(defineProps<ExpandedRowProps>(), { stickyOffset: 0 })

const context = useInjectTableContext()
const renderNode = useRenderNode()

const fixedStyle = computed(() => {
  const { isEmpty, stickyOffset } = props
  if (!(isEmpty ? context.horizonScroll && context.componentWidth : context.fixColumn)) {
    return undefined
  }
  return {
    width: `${context.componentWidth - stickyOffset - (context.fixHeader && !isEmpty ? context.scrollbarSize : 0)}px`,
    position: 'sticky' as const,
    left: `${stickyOffset}px`,
    overflow: 'hidden',
  }
})
</script>

<template>
  <component :is="toTag(component)" :class="className" :style="{ display: expanded ? undefined : 'none' }">
    <Cell :component="cellComponent" :prefix-cls="prefixCls" :col-span="colSpan">
      <div v-if="fixedStyle" :style="fixedStyle" :class="`${prefixCls}-expanded-row-fixed`">
        <component :is="renderNode(content)" />
      </div>
      <component :is="renderNode(content)" v-else />
    </Cell>
  </component>
</template>
