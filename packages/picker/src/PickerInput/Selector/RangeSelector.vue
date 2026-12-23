<script setup lang="ts">
import type { InputRef, RangeSelectorProps, SelectorComponentProps } from './interface'
import { useResizeObserver } from '@v-c/resize-observer'
import { clsx, isVueRenderable } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { onMounted, shallowRef, toRef, watch } from 'vue'
import { callHandlers } from '../../utils/miscUtil'
import { usePickerContext } from '../context'
import ClearIcon from './ClearIcon.vue'
import useInputProps from './hooks/useInputHooks'
import useRootProps from './hooks/useRootProps'
import Icon from './Icon.vue'
import Input from './Input.vue'

defineOptions({ name: 'RangeSelector', inheritAttrs: false })

const props = defineProps<SelectorComponentProps<RangeSelectorProps>>()

const renderNode = useRenderNode()

const ctx = usePickerContext()
const prefixCls = toRef(() => ctx.value.prefixCls!)

// ========================= Refs =========================
const rootRef = shallowRef<HTMLDivElement>()
const inputStartRef = shallowRef<InputRef>()
const inputEndRef = shallowRef<InputRef>()

const getInput = (index: number) => [inputStartRef, inputEndRef][index]?.value

onMounted(() => props.onRoot?.(rootRef.value!))

defineExpose({
  nativeElement: rootRef,
  // Exposed so `useFocusLock` can compare the actually focused element
  // against each field and pull focus back to the expected one.
  // 暴露给 `useFocusLock`，用于比较实际聚焦元素并把焦点拉回预期 field。
  startInput: toRef(() => inputStartRef.value?.inputElement),
  endInput: toRef(() => inputEndRef.value?.inputElement),
  focus: (options?: any) => {
    if (typeof options === 'object') {
      const { index = 0, ...rest } = options || {}
      getInput(index)?.focus(rest)
    }
    else {
      getInput(options ?? 0)?.focus()
    }
  },
  blur: () => {
    getInput(0)?.blur()
    getInput(1)?.blur()
  },
})

// ======================== Props =========================
const rootProps = useRootProps(props.state)

// ======================== Inputs ========================
const [createInputProps] = useInputProps(props.state, (date, index) => props.state.onChange(date, index))

function getInputAttrs(range: 'start' | 'end') {
  return {
    'class': `${prefixCls.value}-input-${range}`,
    'tabindex': props.state.tabindex,
    'data-range': range,
  }
}

const startInputProps = createInputProps(0, () => getInputAttrs('start'))
const endInputProps = createInputProps(1, () => getInputAttrs('end'))

// ====================== ActiveBar =======================
const activeBarStyle = shallowRef<{ position: 'absolute', width: string, left?: string }>({
  position: 'absolute',
  width: '0px',
})

function syncActiveOffset() {
  const input = getInput(props.state.activeIndex!)
  if (input?.nativeElement && rootRef.value) {
    // Input component exposes nativeElement
    const inputRect = input.nativeElement.getBoundingClientRect()
    const parentRect = rootRef.value.getBoundingClientRect()
    const rectOffset = inputRect.left - parentRect.left
    activeBarStyle.value = {
      position: 'absolute',
      width: `${inputRect.width}px`,
      left: `${rectOffset}px`,
    }
    props.state.onActiveInfo([inputRect.left, inputRect.right, parentRect.width])
  }
}

watch(() => props.state.activeIndex, syncActiveOffset, { flush: 'post' })
useResizeObserver(shallowRef(true), rootRef, syncActiveOffset)

// ======================== Render ========================
function isClearShown() {
  const { clearConfig, value, disabled } = props.state
  return !clearConfig.disabled
    && ((value?.[0] && !disabled[0]) || (value?.[1] && !disabled[1]))
}

function getRootClass() {
  const { focused, disabled, invalid, direction } = props.state
  return clsx(prefixCls.value, `${prefixCls.value}-range`, {
    [`${prefixCls.value}-focused`]: focused,
    [`${prefixCls.value}-disabled`]: disabled.every(i => i),
    [`${prefixCls.value}-invalid`]: invalid.some(i => i),
    [`${prefixCls.value}-rtl`]: direction === 'rtl',
  }, props.state.class as string)
}

function onRootClick(event: MouseEvent) {
  callHandlers(props.state.onClick, event)
  props.onTriggerClick?.(event)
}

function onRootMouseDown(event: MouseEvent) {
  const { target } = event
  if (
    target !== inputStartRef.value?.inputElement
    && target !== inputEndRef.value?.inputElement
  ) {
    event.preventDefault()
  }

  callHandlers(props.state.onMousedown, event)
}
</script>

<template>
  <div
    ref="rootRef"
    :class="getRootClass()"
    :style="state.style"
    @click="onRootClick"
    @mousedown="onRootMouseDown"
    @mouseenter="rootProps.onMouseenter"
    @mouseleave="rootProps.onMouseleave"
  >
    <div
      v-if="isVueRenderable(state.prefix)"
      :class="clsx(`${prefixCls}-prefix`, ctx.classNames.prefix)"
      :style="ctx.styles.prefix"
    >
      <component :is="renderNode(state.prefix)" />
    </div>
    <Input ref="inputStartRef" v-bind="startInputProps" />
    <div :class="`${prefixCls}-range-separator`">
      <component :is="renderNode(state.separator ?? '~')" />
    </div>
    <Input ref="inputEndRef" v-bind="endInputProps" />
    <div :class="`${prefixCls}-active-bar`" :style="activeBarStyle" />
    <Icon :icon="state.suffix" />
    <ClearIcon
      v-if="isClearShown()"
      :icon="state.clearConfig.clearIcon"
      :tab-index="state.clearConfig.tabIndex"
      :label="state.clearConfig.label"
      :on-clear="state.onClear"
      :on-blur="state.onClearBlur"
      :on-key-down="state.onClearKeyDown"
    />
  </div>
</template>
