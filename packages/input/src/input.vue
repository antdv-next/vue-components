<script setup lang="ts">
import type { InputFocusOptions } from '@v-c/util/dist/Dom/focus'
import type { HolderRef, InputProps } from './interface'
import { clsx } from '@v-c/util'
import { triggerFocus } from '@v-c/util/dist/Dom/focus'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { KeyCodeStr } from '@v-c/util/dist/KeyCode'
import { computed, mergeProps, nextTick, shallowRef, toRaw, toRef, useAttrs, watch } from 'vue'
import BaseInput from './BaseInput.vue'
import useCount from './hooks/useCount'
import { hasContent, resolveOnChange } from './utils/commonUtils'

defineOptions({ name: 'Input', inheritAttrs: false })

const props = withDefaults(defineProps<InputProps>(), {
  prefixCls: 'vc-input',
  type: 'text',
  prefix: undefined,
  suffix: undefined,
  addonBefore: undefined,
  addonAfter: undefined,
  allowClear: undefined,
  disabled: undefined,
  showCount: undefined,
  readOnly: undefined,
  hidden: undefined,
  changeOnComposing: undefined,
})

defineSlots<{
  prefix?: () => any
  suffix?: () => any
  addonBefore?: () => any
  addonAfter?: () => any
  clearIcon?: () => any
}>()

const attrs = useAttrs()
const renderNode = useRenderNode()

// The Virtual DOM renders again for every changed prop anyway, and `BaseInput` with its slots
// as well, because they are dynamic. Tracking what is only read for that would queue one more
// job per input each time. In Vapor there is nothing raw, and this is `props`.
const rawProps = toRaw(props)

const focused = shallowRef(false)
// Only read by handlers, so these need no ref
let composing = false
let keyLock = false
// Track the value emitted by compositionEnd to dedup Firefox's subsequent input event
let compositionEndValue: string | null = null

function onChange(e: Event) {
  props.onChange?.(e as any)
}
const isLazy = () => !!props.valueModifiers?.lazy

const inputRef = shallowRef<HTMLInputElement>()
const holderRef = shallowRef<HolderRef>()

function focus(option?: InputFocusOptions) {
  if (inputRef.value) {
    triggerFocus(inputRef.value, option)
  }
}

// ====================== Value =======================
// Not `useControlled`: `lazy` keeps a draft that differs from the prop
const value = shallowRef(props.value ?? props.defaultValue)
watch(
  () => props.value,
  (newValue) => {
    value.value = newValue
  },
)
const formatValue = computed(() => value.value === undefined || value.value === null ? '' : String(value.value))

// =================== Select Range ===================
const selection = shallowRef<[start: number, end: number] | null>(null)
watch(
  selection,
  (newSelection) => {
    if (newSelection && inputRef.value) {
      inputRef.value.setSelectionRange(...newSelection)
    }
  },
)

// ====================== Count =======================
const countConfig = useCount(toRef(props, 'count') as any, toRef(props, 'showCount'))
const mergedMax = computed(() => countConfig.value.max || props.maxLength)
const valueLength = computed(() => countConfig.value.strategy(formatValue.value))

const isOutOfRange = computed(() => !!mergedMax.value && valueLength.value > mergedMax.value)

function getDataCount() {
  const { showFormatter } = countConfig.value
  return showFormatter
    ? showFormatter({
        value: formatValue.value,
        count: valueLength.value,
        maxLength: mergedMax.value,
      })
    : `${valueLength.value}${Number(mergedMax.value) > 0 ? ` / ${mergedMax.value}` : ''}`
}

// ======================= Ref ========================
defineExpose({
  focus,
  blur: () => {
    inputRef.value?.blur?.()
  },
  setSelectionRange: (
    start: number,
    end: number,
    direction?: 'forward' | 'backward' | 'none',
  ) => {
    inputRef.value?.setSelectionRange(start, end, direction)
  },
  select: () => {
    inputRef.value?.select()
  },
  input: inputRef,
  nativeElement: computed(() => holderRef.value?.nativeElement || inputRef.value),
})

watch(
  () => props.disabled,
  () => {
    keyLock = false
    if (props.disabled)
      focused.value = false
  },
)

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
      selection.value = [
        inputRef.value?.selectionStart || 0,
        inputRef.value?.selectionEnd || 0,
      ]
    }
  }
  return cutValue
}

/** The state may stay the same while the input does not, and then nothing renders. */
function restoreInput(nextValue: string) {
  if (inputRef.value && inputRef.value.value !== nextValue) {
    inputRef.value.value = nextValue
  }
}

function updateDraftValue(currentValue: string) {
  const cutValue = resolveChangeValue(currentValue)
  value.value = cutValue
  restoreInput(cutValue)
}

function syncControlledValue() {
  if (props.value === undefined) {
    return
  }
  nextTick(() => {
    value.value = props.value
    restoreInput(formatValue.value)
  })
}

function triggerChange(
  e: Event | CompositionEvent,
  currentValue: string,
) {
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

  if (props.value === undefined) {
    value.value = cutValue
  }

  if (inputRef.value) {
    resolveOnChange(inputRef.value, e, onChange, cutValue)
  }
  // Only now, as the event is a copy with the new value while the input has another one
  if (props.value === undefined) {
    restoreInput(cutValue)
  }
  syncControlledValue()
}

function onInternalInput(e: Event) {
  if (isLazy()) {
    updateDraftValue((e.target as HTMLInputElement).value)
    return
  }
  triggerChange(e, (e.target as HTMLInputElement).value)
}

function onInternalChange(e: Event) {
  if (isLazy()) {
    triggerChange(e, (e.target as HTMLInputElement).value)
  }
}

function onInternalCompositionStart(e: CompositionEvent) {
  composing = true
  // Clear stale dedup marker from previous composition cycle
  compositionEndValue = null
  props.onCompositionStart?.(e)
}

function onInternalCompositionEnd(e: CompositionEvent) {
  composing = false
  const currentValue = (e.target as HTMLInputElement).value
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
  props.onCompositionEnd?.(e)
}

function handleKeyDown(e: KeyboardEvent) {
  if (
    e.key === KeyCodeStr.Enter
    && !keyLock
    && !e.isComposing
  ) {
    keyLock = true
    props.onPressEnter?.(e)
  }
  props.onKeyDown?.(e)
}
function handleKeyUp(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    keyLock = false
  }
  props.onKeyUp?.(e)
}

function handleFocus(e: FocusEvent) {
  focused.value = true
  props.onFocus?.(e)
}

function handleBlur(e: FocusEvent) {
  keyLock = false
  focused.value = false
  props.onBlur?.(e)
}

const inputListeners = {
  onInput: onInternalInput,
  onChange: onInternalChange,
  onFocus: handleFocus,
  onBlur: handleBlur,
  onKeydown: handleKeyDown,
  onKeyup: handleKeyUp,
  onCompositionstart: onInternalCompositionStart,
  onCompositionend: onInternalCompositionEnd,
}

function handleReset(e: MouseEvent) {
  compositionEndValue = null
  if (props.value === undefined) {
    value.value = ''
  }
  focus()
  if (inputRef.value) {
    resolveOnChange(inputRef.value, e, onChange)
  }
}

// ==================== Attributes ====================
function getInputClass() {
  const { prefixCls, disabled } = rawProps
  return clsx(prefixCls, disabled && `${prefixCls}-disabled`, rawProps.classNames?.input)
}

const restAttrs = computed<Record<string, any>>(() => {
  // Reading a key is what tracks `attrs` in the Virtual DOM, listing them is not
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

function getInputAttrs(inputProps: Record<string, any>) {
  const rest = restAttrs.value
  const res: Record<string, any> = {}

  // Without what is undefined: writing that to a new element does nothing but cost time,
  // most of all `size`, which throws. It still has to replace an attribute of that name.
  const add = (key: string, value: unknown) => {
    if (value !== undefined || key in rest)
      res[key] = value
  }
  add('placeholder', rawProps.placeholder)
  add('maxlength', rawProps.maxLength)
  add('autocomplete', rawProps.autoComplete)
  add('disabled', rawProps.disabled)
  res.class = [getInputClass(), inputProps.class]
  if (rawProps.styles?.input || inputProps.style)
    res.style = [rawProps.styles?.input, inputProps.style]
  add('size', rawProps.htmlSize)
  add('type', rawProps.type)
  add('readonly', rawProps.readOnly)
  add('hidden', inputProps.hidden)
  // Last: `type`, `min` or `max` would change one that is there already
  res.value = formatValue.value

  Object.assign(res, inputListeners)
  return Object.keys(rest).length ? mergeProps(rest, res) : res
}

function getCountClass(hasSuffix: boolean) {
  const countCls = `${rawProps.prefixCls}-show-count`
  return clsx(`${countCls}-suffix`, hasSuffix && `${countCls}-has-suffix`, rawProps.classNames?.count)
}
</script>

<template>
  <BaseInput
    ref="holderRef"
    :value="formatValue"
    :prefix-cls="rawProps.prefixCls"
    :class="[$attrs.class, isOutOfRange && `${rawProps.prefixCls}-out-of-range`]"
    :style="$attrs.style as any"
    :allow-clear="rawProps.allowClear"
    :handle-reset="handleReset"
    :suffix="rawProps.suffix"
    :prefix="rawProps.prefix"
    :addon-before="rawProps.addonBefore"
    :addon-after="rawProps.addonAfter"
    :focused="focused"
    :trigger-focus="focus"
    :disabled="rawProps.disabled"
    :read-only="rawProps.readOnly"
    :class-names="rawProps.classNames"
    :styles="rawProps.styles"
    :data-attrs="rawProps.dataAttrs"
    :components="rawProps.components"
    :hidden="rawProps.hidden"
    :on-clear="rawProps.onClear"
    :classes="rawProps.classes"
  >
    <template #input="{ inputProps }">
      <input ref="inputRef" v-bind="getInputAttrs(inputProps)">
    </template>
    <template v-if="$slots.prefix" #prefix>
      <slot name="prefix" />
    </template>
    <template v-if="countConfig.show || hasContent($slots.suffix, rawProps.suffix)" #suffix>
      <span
        v-if="countConfig.show"
        :class="getCountClass(hasContent($slots.suffix, rawProps.suffix))"
        :style="rawProps.styles?.count"
      >
        <component :is="renderNode(getDataCount())" />
      </span>
      <slot v-if="$slots.suffix" name="suffix" />
      <component :is="renderNode(rawProps.suffix)" v-else />
    </template>
    <template v-if="$slots.addonBefore" #addonBefore>
      <slot name="addonBefore" />
    </template>
    <template v-if="$slots.addonAfter" #addonAfter>
      <slot name="addonAfter" />
    </template>
    <template v-if="$slots.clearIcon" #clearIcon>
      <slot name="clearIcon" />
    </template>
  </BaseInput>
</template>
