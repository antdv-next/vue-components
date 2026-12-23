<script setup lang="ts">
import type { InputRef, SelectorComponentProps, SingleSelectorProps } from '../interface'
import { clsx, isVueRenderable } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { onMounted, shallowRef, toRef } from 'vue'
import { isSame } from '../../../utils/dateUtil'
import { callHandlers } from '../../../utils/miscUtil'
import { usePickerContext } from '../../context'
import ClearIcon from '../ClearIcon.vue'
import useInputProps from '../hooks/useInputHooks'
import useRootProps from '../hooks/useRootProps'
import Icon from '../Icon.vue'
import Input from '../Input.vue'
import MultipleDates from './MultipleDates.vue'

defineOptions({ name: 'SingleSelector', inheritAttrs: false })

const props = defineProps<SelectorComponentProps<SingleSelectorProps>>()

const renderNode = useRenderNode()

// ======================== Prefix ========================
const ctx = usePickerContext()
const prefixCls = toRef(() => ctx.value.prefixCls!)

// ========================= Refs =========================
const rootRef = shallowRef<HTMLDivElement>()
const inputRef = shallowRef<InputRef & Partial<HTMLInputElement>>()

onMounted(() => props.onRoot?.(rootRef.value!))

defineExpose({
  nativeElement: rootRef,
  focus: (options?: FocusOptions) => {
    inputRef.value?.focus(options)
  },
  blur: () => {
    inputRef.value?.blur()
  },
})

// ======================== Props =========================
const rootProps = useRootProps(props.state)

// ======================== Change ========================
function onSingleChange(date: any) {
  props.state.onChange([date], 'input')
}

function onMultipleRemove(date: any) {
  const { value, generateConfig, locale, internalPicker, open, onChange } = props.state
  const nextValues = (value || []).filter(
    oriDate => oriDate && !isSame(generateConfig, locale, oriDate, date, internalPicker),
  )
  // An open popup keeps removal temporary until confirmation. Removing while
  // closed is final and submits through the explicit `remove` source.
  // popup 打开时仅保留临时删除值并等待确认；关闭时删除是最终操作，通过
  // 明确的 `remove` 来源提交。
  onChange(nextValues, open ? 'input' : 'remove')
}

// ======================== Inputs ========================
const [createInputProps, getText] = useInputProps(props.state, onSingleChange)
const inputProps = createInputProps(
  undefined,
  () => ({ 'aria-required': false, 'tabindex': props.state.tabindex }),
  () => props.state.focused,
)

// ======================== Render ========================
function isClearShown() {
  const { clearConfig, value, disabled } = props.state
  return !clearConfig.disabled && !!value?.length && !disabled
}

function getRootClass() {
  const { multiple, focused, disabled, invalid, direction } = props.state
  return clsx(
    prefixCls.value,
    {
      [`${prefixCls.value}-multiple`]: multiple,
      [`${prefixCls.value}-focused`]: focused,
      [`${prefixCls.value}-disabled`]: disabled,
      [`${prefixCls.value}-invalid`]: invalid,
      [`${prefixCls.value}-rtl`]: direction === 'rtl',
    },
    props.state.class as string,
  )
}

function onRootClick(event: MouseEvent) {
  callHandlers(props.state.onClick, event)
  props.onTriggerClick?.(event)
}

function onRootMouseDown(event: MouseEvent) {
  // Not lose current input focus
  if (event.target !== inputRef.value?.inputElement) {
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
    <template v-if="state.multiple">
      <MultipleDates
        :prefix-cls="prefixCls"
        :value="state.value || []"
        :on-remove="onMultipleRemove"
        :format-date="getText"
        :max-tag-count="state.maxTagCount"
        :disabled="state.disabled"
        :remove-icon="state.removeIcon"
        :placeholder="state.placeholder"
        :tag-render="state.tagRender"
      />
      <input
        ref="inputRef"
        :class="`${prefixCls}-multiple-input`"
        readonly
        :tabindex="state.tabindex"
        :value="(state.value || []).map(getText).join(',')"
      >
      <Icon :icon="state.suffix" />
      <ClearIcon
        v-if="isClearShown()"
        :icon="state.clearConfig.clearIcon"
        :tab-index="state.clearConfig.tabIndex"
        :label="state.clearConfig.label"
        :on-clear="state.onClear"
        :on-blur="state.onClearBlur"
      />
    </template>
    <Input v-else ref="inputRef" v-bind="inputProps" :suffix="state.suffix">
      <ClearIcon
        v-if="isClearShown()"
        :icon="state.clearConfig.clearIcon"
        :tab-index="state.clearConfig.tabIndex"
        :label="state.clearConfig.label"
        :on-clear="state.onClear"
        :on-blur="state.onClearBlur"
      />
    </Input>
  </div>
</template>
