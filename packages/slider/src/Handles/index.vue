<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { HandlesRef, RenderProps } from '../interface'
import { ref } from 'vue'
import { getIndex } from '../util'
import Handle from './Handle.vue'

defineOptions({ name: 'Handles' })

defineProps<{
  prefixCls: string
  values: number[]
  handleStyle?: CSSProperties | CSSProperties[]
  handleRender?: (props: RenderProps) => any
  activeHandleRender?: (props: RenderProps) => any
  draggingIndex: number
  draggingDelete: boolean
}>()

const emit = defineEmits<{
  focus: [e: FocusEvent]
  blur: [e: FocusEvent]
  startMove: [e: MouseEvent | TouchEvent, valueIndex: number]
  offsetChange: [value: number | 'min' | 'max', valueIndex: number]
  delete: [index: number]
  changeComplete: []
}>()

const handleRefs: Record<number, HTMLElement> = {}

// =========================== Active ===========================
// Of the last handle, only used to render a tooltip with `activeHandleRender`
const activeVisible = ref(false)
const activeIndex = ref(-1)

function onActive(index: number) {
  activeIndex.value = index
  activeVisible.value = true
}

function onHandleFocus(e: FocusEvent, index: number) {
  onActive(index)
  emit('focus', e)
}

function onHandleMouseEnter(_e: MouseEvent, index: number) {
  onActive(index)
}

const onHandleBlur = (e: FocusEvent) => emit('blur', e)

function setHandleRef(index: number, node: any) {
  if (!node) {
    delete handleRefs[index]
  }
  else {
    handleRefs[index] = node
  }
}

defineExpose<HandlesRef>({
  focus: (index: number) => {
    handleRefs[index]?.focus()
  },
  hideHelp: () => {
    activeVisible.value = false
  },
})
</script>

<template>
  <Handle
    v-for="(value, index) in values"
    :key="index"
    :ref="node => setHandleRef(index, node)"
    :prefix-cls="prefixCls"
    :dragging="draggingIndex === index"
    :dragging-delete="draggingIndex === index && draggingDelete"
    :style="getIndex(handleStyle, index)"
    :value="value"
    :value-index="index"
    :render="handleRender"
    @start-move="(e, valueIndex) => emit('startMove', e, valueIndex)"
    @offset-change="(offset, valueIndex) => emit('offsetChange', offset, valueIndex)"
    @delete="valueIndex => emit('delete', valueIndex)"
    @change-complete="emit('changeComplete')"
    @focus="onHandleFocus"
    @blur="onHandleBlur"
    @mouseenter="onHandleMouseEnter"
  />
  <Handle
    v-if="activeHandleRender && activeVisible"
    key="a11y"
    :prefix-cls="prefixCls"
    :dragging="draggingIndex !== -1"
    :dragging-delete="draggingDelete"
    :style="{ pointerEvents: 'none' }"
    :value="values[activeIndex]"
    :value-index="null"
    :render="activeHandleRender"
    aria-hidden="true"
    @blur="onHandleBlur"
  />
</template>
