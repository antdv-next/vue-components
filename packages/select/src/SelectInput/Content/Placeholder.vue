<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { PlaceholderProps } from '../interface'
import { clsx } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import useBaseProps from '../../hooks/useBaseProps'
import { useSelectInputContext } from '../context'

defineOptions({ name: 'Placeholder', inheritAttrs: false })

const props = withDefaults(defineProps<PlaceholderProps>(), {
  show: undefined,
})

const selectInputContext = useSelectInputContext()
const baseProps = useBaseProps()
const renderNode = useRenderNode()
const emptyNode = null

function getPlaceholderStyle(): CSSProperties {
  return {
    // Only pin `hidden`; emitting an explicit `visible` would break
    // inheritance from an ancestor that hides the whole control.
    ...(props.show ?? true ? {} : { visibility: 'hidden' }),
    ...baseProps.value?.styles?.placeholder,
  }
}
</script>

<template>
  <div
    v-if="!selectInputContext?.displayValues?.length"
    :class="clsx(`${selectInputContext?.prefixCls}-placeholder`, baseProps?.classNames?.placeholder)"
    :style="getPlaceholderStyle()"
  >
    <component :is="renderNode(selectInputContext?.placeholder)" />
  </div>
  <component :is="emptyNode" v-else />
</template>
