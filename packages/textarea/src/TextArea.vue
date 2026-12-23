<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { ResizableTextAreaRef, TextAreaProps } from './interface'
import { BaseInput, resolveOnChange, useCount } from '@v-c/input'
import { clsx, useAllowClear } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { KeyCodeStr } from '@v-c/util/dist/KeyCode'
import { computed, nextTick, normalizeStyle, shallowRef, toRaw, toRef, useAttrs, watch } from 'vue'
import assignProps from './assignProps'
import ResizableTextArea from './ResizableTextArea.vue'
import useSlotValue from './useSlotValue'

defineOptions({ name: 'TextArea', inheritAttrs: false })

const props = withDefaults(defineProps<TextAreaProps>(), {
  prefixCls: 'vc-textarea',
  disabled: undefined,
  autoSize: undefined,
  allowClear: undefined,
  suffix: undefined,
  showCount: undefined,
  hidden: undefined,
  readOnly: undefined,
  autoFocus: undefined,
  changeOnComposing: undefined,
})

const NATIVE_PROPS: (keyof TextAreaProps)[] = ['defaultValue', 'placeholder', 'autoFocus', 'count', 'onKeyup']

const attrs = useAttrs()
const renderNode = useRenderNode()

// For what is only read to render, which the Virtual DOM does for every changed prop anyway.
// That includes the slots: `BaseInput` renders them each time, as one of them is conditional.
// In Vapor there is nothing raw. A function, as the template would ask the props if they are a ref.
const rawProps = toRaw(props)
const getProps = () => rawProps

// Not `useControlled`: `lazy` keeps a draft that differs from the prop
const value = shallowRef(props.value ?? props.defaultValue ?? '')
watch(
  () => props.value,
  () => {
    value.value = props.value
  },
)
const formatValue = computed(() => value.value === undefined || value.value === null ? '' : String(value.value))
const focused = shallowRef(false)
// Only read by handlers, so these need no ref
let composing = false
// Track the value emitted by compositionEnd to dedup Firefox's subsequent input event
let compositionEndValue: string | null = null
const isLazy = () => !!props.valueModifiers?.lazy

const textareaResized = shallowRef(false)

// =============================== Ref ================================
const clearConfig = useAllowClear(() => props.allowClear)
const holderRef = shallowRef<{ nativeElement: HTMLElement | null }>()
const resizableTextAreaRef = shallowRef<ResizableTextAreaRef>()
const getTextArea = () => resizableTextAreaRef.value?.textArea

function focus() {
  getTextArea()!.focus()
}

defineExpose({
  resizableTextArea: resizableTextAreaRef,
  focus,
  blur: () => {
    getTextArea()!.blur()
  },
  nativeElement: computed(() => holderRef.value?.nativeElement || getTextArea()),
})

watch(
  () => props.disabled,
  () => {
    if (props.disabled) {
      focused.value = false
    }
  },
  { flush: 'post' },
)

// =========================== Select Range ===========================
const selection = shallowRef<[number, number] | null>(null)
watch(
  selection,
  () => {
    if (selection.value) {
      getTextArea()?.setSelectionRange(...selection.value)
    }
  },
)

// ============================== Count ===============================
const countConfig = useCount(toRef(props, 'count') as any, toRef(props, 'showCount'))
const getMax = () => countConfig.value.max ?? props.maxLength

const valueLength = computed(() => countConfig.value.strategy(formatValue.value))

function isOutOfRange() {
  const max = getMax()
  return !!max && valueLength.value > max
}

const dataCount = computed<any>(() => {
  const { show, showFormatter } = countConfig.value
  const maxLength = getMax()
  if (!show) {
    return undefined
  }
  return showFormatter
    ? showFormatter({
        value: formatValue.value,
        count: valueLength.value,
        maxLength,
      })
    : `${valueLength.value}${Number(maxLength) > 0 ? ` / ${maxLength}` : ''}`
})

const [getValue, getSlotValue] = useSlotValue(formatValue)
const [getCount, getSlotCount] = useSlotValue(dataCount)

// ============================== Change ==============================
function resolveChangeValue(currentValue: string) {
  let cutValue = currentValue
  const config = countConfig.value
  if (
    !composing
    && config.exceedFormatter
    && config.max
    && config.strategy(currentValue) > config.max
  ) {
    cutValue = config.exceedFormatter(currentValue, {
      max: config.max,
    })

    if (currentValue !== cutValue) {
      const textarea = getTextArea()
      selection.value = [
        textarea?.selectionStart || 0,
        textarea?.selectionEnd || 0,
      ]
    }
  }
  return cutValue
}

/** The state may stay the same while the textarea does not, and then nothing renders. */
function restoreTextArea(nextValue: string) {
  const textarea = getTextArea()
  if (textarea && textarea.value !== nextValue) {
    textarea.value = nextValue
  }
}

function updateDraftValue(currentValue: string) {
  const cutValue = resolveChangeValue(currentValue)
  restoreTextArea(cutValue)
  value.value = cutValue
}

function syncControlledValue() {
  if (props.value === undefined) {
    return
  }
  nextTick(() => {
    value.value = props.value
    restoreTextArea(props.value === null ? '' : String(props.value))
  })
}

function triggerChange(e: Event, currentValue: string) {
  // Skip during IME composition to avoid emitting intermediate values
  if (composing && !props.changeOnComposing) {
    return
  }

  // Dedup: Firefox fires input event(s) AFTER compositionend with the same value.
  // Keep blocking until a genuinely different value arrives.
  if (compositionEndValue !== null) {
    if (currentValue === compositionEndValue) {
      return
    }
    compositionEndValue = null
  }

  const cutValue = resolveChangeValue(currentValue)
  restoreTextArea(cutValue)
  value.value = cutValue

  // Not `currentTarget`, which is the document where Vapor delegates the event
  resolveOnChange(e.target as HTMLTextAreaElement, e, props.onChange as any, cutValue)
  syncControlledValue()
}

// =========================== Value Update ===========================
function onInternalCompositionStart() {
  composing = true
  // Clear stale dedup marker from previous composition cycle
  compositionEndValue = null
}

function onInternalCompositionEnd(e: CompositionEvent) {
  composing = false
  const currentValue = (e.target as HTMLTextAreaElement).value
  // When changeOnComposing is true, the input event before compositionend
  // already fired onChange with the final value — skip to avoid duplicate.
  // When guard is on (default), the input event was blocked, so we must
  // trigger here as Chrome/Safari fire input BEFORE compositionend.
  // Also skip if value hasn't changed (e.g. composition cancelled via Esc).
  if (!props.changeOnComposing && currentValue !== formatValue.value) {
    if (isLazy()) {
      updateDraftValue(currentValue)
    }
    else {
      triggerChange(e, currentValue)
    }
  }
  // Always set dedup ref after compositionend: Firefox fires input event(s)
  // after compositionend regardless of whether value changed or not
  if (!props.changeOnComposing && !isLazy()) {
    compositionEndValue = currentValue
  }
}

function onInternalInput(e: any) {
  if (isLazy()) {
    updateDraftValue(e.target.value)
  }
  props.onInput?.(e)
}

function onInternalChange(e: any) {
  triggerChange(e, e.target.value)
}

function handleKeyDown(e: KeyboardEvent) {
  if (e.key === KeyCodeStr.Enter && !e.isComposing) {
    props.onPressEnter?.(e)
  }
  props.onKeydown?.(e)
}

function handleFocus(e: FocusEvent) {
  focused.value = true
  props.onFocus?.(e)
}

function handleBlur(e: FocusEvent) {
  focused.value = false
  props.onBlur?.(e)
}

// ============================== Reset ===============================
function handleReset(e: MouseEvent) {
  compositionEndValue = null
  value.value = ''
  restoreTextArea('')
  focus()
  resolveOnChange(getTextArea()!, e, props.onChange as any)
}

function handleResize(size: { width: number, height: number }) {
  props.onResize?.(size)
  if (getTextArea()?.style.height) {
    textareaResized.value = true
  }
}

// ============================== Render ==============================
const nativeAttrs = computed(() => {
  // Reading a key is what tracks `attrs` in the Virtual DOM, listing them is not
  const { class: _class, style: _style, ...restAttrs } = attrs
  assignProps(restAttrs, props, NATIVE_PROPS)
  return restAttrs
})

function getClassNames() {
  const { prefixCls, classNames, showCount } = rawProps
  return {
    ...classNames,
    affixWrapper: clsx(classNames?.affixWrapper, {
      [`${prefixCls}-show-count`]: showCount,
      [`${prefixCls}-textarea-allow-clear`]: !clearConfig.value.disabled,
    }),
  }
}

const getCountClass = () => clsx(`${rawProps.prefixCls}-data-count`, rawProps.classNames?.count)

function getDataAttrs(): any {
  const count = getCount()
  return { affixWrapper: { 'data-count': typeof count === 'string' ? count : undefined } }
}

function getRootStyle(): any {
  const isPureTextArea = !rawProps.autoSize && !rawProps.showCount && clearConfig.value.disabled
  return [attrs.style, textareaResized.value && !isPureTextArea ? { height: 'auto' } : null]
}

/** The textarea is what the handle shows on, whichever element has the style. */
function getResizeStyle(): CSSProperties {
  return { resize: (normalizeStyle([attrs.style]) as CSSProperties).resize }
}
</script>

<template>
  <BaseInput
    ref="holderRef"
    :value="getValue()"
    :allow-clear="getProps().allowClear"
    :handle-reset="handleReset"
    :suffix="getProps().suffix"
    :prefix-cls="getProps().prefixCls"
    :class-names="getClassNames()"
    :disabled="getProps().disabled"
    :focused="focused"
    :class="[$attrs.class, isOutOfRange() && `${getProps().prefixCls}-out-of-range`]"
    :style="getRootStyle()"
    :data-attrs="getDataAttrs()"
    :hidden="getProps().hidden"
    :read-only="getProps().readOnly"
    :on-clear="getProps().onClear"
  >
    <template #input="{ inputProps }">
      <ResizableTextArea
        v-bind="nativeAttrs"
        ref="resizableTextAreaRef"
        :auto-size="getProps().autoSize"
        :value-modifiers="getProps().valueModifiers"
        :on-input="onInternalInput"
        :on-change="onInternalChange"
        :on-keydown="handleKeyDown"
        :on-focus="handleFocus"
        :on-blur="handleBlur"
        :class="[getProps().classNames?.textarea, inputProps.class]"
        :style="[getResizeStyle(), getProps().styles?.textarea, inputProps.style]"
        :disabled="getProps().disabled"
        :value="getSlotValue()"
        :prefix-cls="getProps().prefixCls"
        :on-resize="handleResize"
        :read-only="getProps().readOnly"
        @compositionstart="onInternalCompositionStart"
        @compositionend="onInternalCompositionEnd"
      />
    </template>
    <template v-if="countConfig.show" #suffix>
      <component :is="renderNode(getProps().suffix)" />
      <span v-if="countConfig.showFormatter" :class="getCountClass()" :style="getProps().styles?.count">
        <component :is="renderNode(getSlotCount())" />
      </span>
      <span v-else :class="getCountClass()" :style="getProps().styles?.count">{{ getSlotCount() }}</span>
    </template>
  </BaseInput>
</template>
