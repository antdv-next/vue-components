<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { TabPaneProps } from '../interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import useStable from '@v-c/util/dist/hooks/useStable'
import useHasContent from './useHasContent'

defineOptions({
  name: 'TabPane',
  inheritAttrs: false,
})

const props = withDefaults(defineProps<TabPaneProps & {
  /** `false` hides it with `display: none`, once a `Transition` around it is done. */
  shown?: boolean
  hiddenClass?: boolean
  contentStyle?: CSSProperties
  contentClassName?: string
}>(), {
  shown: true,
})
const slots = defineSlots<{ default?: () => any }>()

const renderNode = useRenderNode()
const { hasContent, onFallback } = useHasContent(slots)

const getChildren = useStable(() => props.children)

function renderFallback() {
  onFallback()
  const children = getChildren()
  return typeof children === 'function' ? (children as () => any)() : children
}
</script>

<template>
  <div
    v-show="shown"
    :id="id ? `${id}-panel-${tabKey}` : undefined"
    role="tabpanel"
    :tabindex="active && hasContent() ? 0 : -1"
    :aria-labelledby="id ? `${id}-tab-${tabKey}` : undefined"
    :aria-hidden="!active"
    :style="{ ...contentStyle, ...style }"
    :class="[prefixCls, active && `${prefixCls}-active`, contentClassName, className, hiddenClass && `${prefixCls}-hidden`]"
  >
    <slot>
      <component :is="renderNode(renderFallback)" />
    </slot>
  </div>
</template>
