<script setup lang="ts">
import type { InputProps } from './interface'
import { clsx } from '@v-c/util'
import { KeyCodeStr } from '@v-c/util/dist/KeyCode'
import { computed, nextTick, shallowRef, useAttrs, watch } from 'vue'
import useBaseProps from '../hooks/useBaseProps'
import { isCreatedNode } from '../utils/commonUtil'
import { useSelectInputContext } from './context'
import CustomNode from './CustomNode'

defineOptions({ name: 'Input', inheritAttrs: false })

const props = withDefaults(defineProps<InputProps>(), {
  readOnly: undefined,
  syncWidth: undefined,
})

const attrs = useAttrs()
const selectInputContext = useSelectInputContext()
const baseProps = useBaseProps()

// Used to handle input method composition status
const compositionStatusRef = shallowRef(false)
// Used to handle paste content, similar to original Selector implementation
const pastedTextRef = shallowRef<string | null>(null)

// ============================== Refs ==============================
const inputRef = shallowRef<HTMLInputElement>()

let customInput: any
function setCustomInput(node: any) {
  // In Vapor the next one may be there before the last one is gone
  if (node)
    inputRef.value = customInput = node
  else if (inputRef.value === customInput)
    inputRef.value = undefined
}

defineExpose({
  input: inputRef,
})

// ============================== Data ==============================
// Handle input changes
function handleChange(event: Event) {
  const { tokenWithEnter, onSearch } = selectInputContext.value ?? {}
  let { value: nextVal } = event.target as any
  // Handle pasted text with tokenWithEnter, similar to original Selector implementation
  if (tokenWithEnter && pastedTextRef.value && /[\r\n]/.test(pastedTextRef.value)) {
    // CRLF will be treated as a single space for input element
    const replacedText = pastedTextRef.value
      .replace(/[\r\n]+$/, '')
      .replace(/\r\n/g, ' ')
      .replace(/[\r\n]/g, ' ')
    nextVal = nextVal.replace(replacedText, pastedTextRef.value)
  }
  // Reset pasted text reference
  pastedTextRef.value = null
  // Call onSearch callback
  if (onSearch) {
    onSearch(nextVal, true, compositionStatusRef.value)
  }
  // Call original onChange callback
  props.onChange?.(event)
}

// ============================ Keyboard ============================
// Handle keyboard events
function handleKeyDown(event: KeyboardEvent) {
  const { mode, onSearchSubmit } = selectInputContext.value ?? {}
  const { key } = event
  const { value: nextVal } = event.currentTarget as any
  const isOpen = !!baseProps.value?.open
  // Handle Enter key submission - referencing Selector implementation

  if (
    key === KeyCodeStr.Enter
    && mode === 'tags'
    && !isOpen
    && !compositionStatusRef.value
    && onSearchSubmit
  ) {
    onSearchSubmit(nextVal)
  }
  // Call original onKeyDown callback
  props.onKeyDown?.(event)
}

// Handle blur events
function handleBlur(event: FocusEvent) {
  const { onInputBlur } = selectInputContext.value ?? {}
  // Call onInputBlur callback
  onInputBlur?.()

  // Call original onBlur callback
  props.onBlur?.(event)
}

// Handle input method composition start
function handleCompositionStart() {
  compositionStatusRef.value = true
}

// Handle input method composition end
function handleCompositionEnd(event: CompositionEvent) {
  const { mode, onSearch } = selectInputContext.value ?? {}
  compositionStatusRef.value = false
  if (mode !== 'combobox') {
    const { value: nextVal } = event.currentTarget as any
    onSearch?.(nextVal, true, false)
  }
}

// Handle paste events to track pasted content
function handlePaste(event: ClipboardEvent) {
  const { clipboardData } = event
  const pastedValue = clipboardData?.getData?.('text')
  pastedTextRef.value = pastedValue || ''
}

// ============================= Width ==============================
const widthCssVar = shallowRef<number>()

// When syncWidth is enabled, adjust input width based on content
watch(
  [() => props.syncWidth, () => props.value],
  async () => {
    await nextTick()
    const input = inputRef.value
    if (props.syncWidth && input) {
      input.style.width = '0px'
      const scrollWidth = input.scrollWidth
      widthCssVar.value = scrollWidth
      // Reset input style
      input.style.width = ''
    }
  },
  {
    immediate: true,
  },
)

// ============================= Render =============================
const inputComponent = computed(() => selectInputContext.value?.components?.input)

function getInputProps(): Record<string, any> {
  const { style, autoComplete, className, value, readOnly } = props
  const {
    prefixCls,
    autoFocus,
    autoComplete: contextAutoComplete,
  } = selectInputContext.value ?? {}
  const { styles, id, classNames, open, activeDescendantId, disabled } = baseProps.value ?? {}

  // The browser has changed the value of the element already when a search is not taken
  // over by `value`. Following what a search may change puts it back.
  void baseProps.value?.searchValue
  void baseProps.value?.rawOpen
  void selectInputContext.value?.displayValues

  return {
    id,
    'type': 'text',
    readOnly,
    ...attrs,
    'style': {
      ...styles?.input,
      ...style,
      '--select-input-width': widthCssVar.value,
    },
    autoFocus,
    'autocomplete': autoComplete ?? contextAutoComplete ?? 'off',
    'class': clsx(`${prefixCls}-input`, classNames?.input, className),
    disabled,
    'value': value || '',
    'onInput': handleChange,
    'onKeydown': handleKeyDown,
    'onBlur': handleBlur,
    'onPaste': handlePaste,
    'onCompositionstart': handleCompositionStart,
    'onCompositionend': handleCompositionEnd,
    // Accessibility attributes
    'role': 'combobox',
    'aria-expanded': open || false,
    'aria-haspopup': 'listbox',
    'aria-owns': `${id}_list`,
    'aria-autocomplete': 'list',
    'aria-controls': `${id}_list`,
    'aria-activedescendant': open ? activeDescendantId : undefined,
  }
}

function getCustomInputProps() {
  const inputProps = getInputProps()
  return isCreatedNode(inputComponent.value)
    ? { placeholder: props.placeholder || selectInputContext.value?.placeholder, ...inputProps }
    : inputProps
}
</script>

<template>
  <CustomNode v-if="inputComponent" :node="inputComponent" :bind="getCustomInputProps()" :set-ref="setCustomInput" />
  <input v-else ref="inputRef" v-bind="getInputProps()">
</template>
