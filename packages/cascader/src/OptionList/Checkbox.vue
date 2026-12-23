<script setup lang="ts">
import { clsx } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { useCascaderContext } from '../context'
import { copyNode } from '../utils/labelUtil'

export interface CheckboxProps {
  prefixCls: string
  checked?: boolean
  halfChecked?: boolean
  disabled?: boolean
  onClick?: (event: MouseEvent) => void
  disableCheckbox?: boolean
}

defineProps<CheckboxProps>()

const context = useCascaderContext()
const renderNode = useRenderNode()

function getCustomCheckbox() {
  const checkable = context.value?.checkable
  return typeof checkable !== 'boolean' ? copyNode(checkable) : null
}
</script>

<template>
  <span
    :class="clsx(prefixCls, {
      [`${prefixCls}-checked`]: checked,
      [`${prefixCls}-indeterminate`]: !checked && halfChecked,
      [`${prefixCls}-disabled`]: disabled || disableCheckbox,
    })"
    @click="onClick?.($event)"
  >
    <component :is="renderNode(getCustomCheckbox())" />
  </span>
</template>
