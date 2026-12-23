<script setup lang="ts">
import type { AddButtonProps } from '../interface'
import { isVueRenderable } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import useStable from '@v-c/util/dist/hooks/useStable'
import { shallowRef } from 'vue'
import useFreshNode from '../hooks/useFreshNode'

defineOptions({
  name: 'AddButton',
  inheritAttrs: false,
})

const props = defineProps<AddButtonProps>()

const renderNode = useRenderNode()
const freshNode = useFreshNode()
const buttonRef = shallowRef<HTMLButtonElement>()
const getIcon = useStable(() => isVueRenderable(props.editable?.addIcon) ? props.editable!.addIcon : '+')

function handleClick(event: MouseEvent) {
  props.editable?.onEdit('add', { event })
}

defineExpose({
  buttonRef,
})
</script>

<template>
  <button
    v-if="editable && editable.showAdd !== false"
    ref="buttonRef"
    type="button"
    :class="`${prefixCls}-nav-add`"
    :style="style"
    :aria-label="locale?.addAriaLabel || 'Add tab'"
    @click="handleClick"
  >
    <component :is="renderNode(freshNode(getIcon()))" />
  </button>
</template>
