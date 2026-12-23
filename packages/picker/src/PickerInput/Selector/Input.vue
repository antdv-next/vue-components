<script setup lang="ts">
import type { InputProps } from './interface'
import { clsx } from '@v-c/util'
import { computed, onBeforeUnmount, shallowRef, toRef, watch } from 'vue'
import { leftPad } from '../../utils/miscUtil'
import { usePickerContext } from '../context'
import useLockEffect from '../hooks/useLockEffect'
import Icon from './Icon.vue'
import MaskFormat from './MaskFormat'
import { getMaskRange, raf } from './util'

defineOptions({ name: 'Input', inheritAttrs: false })

const props = withDefaults(defineProps<InputProps>(), { suffix: undefined })

defineSlots<{
  /** The clear button */
  default?: () => any
}>()

const pickerCtx = usePickerContext()

/** A slot without content renders nothing. This leaves the placeholder a vnode of `null` has. */
const emptyNode: any = null

const inputPrefixCls = toRef(() => `${pickerCtx.value.prefixCls}-input`)

// ======================== Value =========================
const focused = shallowRef(false)
const internalInputValue = shallowRef(props.value)
const focusCellText = shallowRef('')
const focusCellIndex = shallowRef<number | null>(null)
const forceSelectionSyncMark = shallowRef<object | null>(null)

const inputValue = toRef(() => internalInputValue.value || '')

// Sync value if needed
watch(() => props.value, (val) => {
  internalInputValue.value = val
})

// ========================= Refs =========================
const holderRef = shallowRef<HTMLDivElement>()
const inputRef = shallowRef<any>()

/** A custom component is asked for what it exposes. If there is nothing, take its element. */
function getInput(): HTMLInputElement | undefined {
  const input = inputRef.value
  return typeof input?.focus === 'function' ? input : holderRef.value?.querySelector('input') ?? undefined
}

defineExpose({
  nativeElement: holderRef,
  inputElement: toRef(getInput),
  focus: (options?: FocusOptions) => {
    getInput()?.focus(options)
  },
  blur: () => {
    getInput()?.blur()
  },
})

// ======================== Format ========================
const maskFormat = computed(() => new MaskFormat(props.format || ''))

const selectionRange = computed(() => {
  if (props.helped) {
    return [0, 0]
  }
  return maskFormat.value.getSelection(focusCellIndex.value!)
})

const selectionStart = toRef(() => selectionRange.value[0])
const selectionEnd = toRef(() => selectionRange.value[1])

// ======================== Modify ========================
// When input modify content, trigger `onHelp` if is not the format
function onModify(text: string) {
  if (text && text !== props.format && text !== props.value) {
    props.onHelp()
  }
}

// ======================== Change ========================
/**
 * Triggered by paste, keyDown and focus to show format
 */
function triggerInputChange(text: string) {
  if (props.validateFormat(text)) {
    props.onChange(text)
  }
  internalInputValue.value = text
  onModify(text)
}

// Directly trigger `onChange` if `format` is empty
function onInternalChange(event: Event) {
  const target = event.target as HTMLInputElement
  if (props.format) {
    // `keydown` and `paste` have done it all. Take back what the browser inserts afterwards,
    // since no render follows that would.
    target.value = inputValue.value
    forceSelectionSyncMark.value = {}
  }
  else {
    const text = target.value

    onModify(text)
    internalInputValue.value = text
    props.onChange(text)
  }
}

function onFormatPaste(event: ClipboardEvent) {
  // Get paste text
  const pasteText = event.clipboardData?.getData('text') || ''

  if (props.validateFormat(pasteText)) {
    triggerInputChange(pasteText)
  }
}

// ======================== Mouse =========================
// When `mouseDown` get focus, it's better to not to change the selection
// Since the up position maybe not is the first cell
let mouseDown = false

function onFormatMouseDown() {
  mouseDown = true
}

function onFormatMouseUp(event: MouseEvent) {
  const { selectionStart: start } = event.target as HTMLInputElement

  const closeMaskIndex = maskFormat.value.getMaskCellIndex(start!)
  focusCellIndex.value = closeMaskIndex

  // Force update the selection
  forceSelectionSyncMark.value = {}

  mouseDown = false
}

// ====================== Focus Blur ======================
function onSharedFocus(event: FocusEvent) {
  props.onFocus?.(event)
}

function onFormatFocus(event: FocusEvent) {
  focused.value = true
  focusCellIndex.value = 0
  focusCellText.value = ''

  onSharedFocus(event)
}

function onSharedBlur(event: FocusEvent) {
  props.onBlur?.(event)
}

function onFormatBlur(event: FocusEvent) {
  focused.value = false

  onSharedBlur(event)
}

// ======================== Active ========================
// Check if blur need reset input value
useLockEffect(toRef(() => props.active), () => {
  if (!props.active && !props.preserveInvalidOnBlur) {
    internalInputValue.value = props.value
  }
})

// ======================= Keyboard =======================
function onSharedKeyDown(event: KeyboardEvent) {
  if (event.key === 'Enter' && props.validateFormat(inputValue.value)) {
    props.onSubmit()
  }

  props.onKeyDown?.(event)
}

function onFormatKeyDown(event: KeyboardEvent) {
  onSharedKeyDown(event)

  const { key } = event

  // Save the cache with cell text
  let nextCellText: string | null = null

  // Fill in the input
  let nextFillText: string | null = null

  const maskCellLen = selectionEnd.value - selectionStart.value
  const cellFormat = props.format!.slice(selectionStart.value, selectionEnd.value)

  // Cell Index
  const offsetCellIndex = (offset: number) => {
    const idx = focusCellIndex.value!
    let nextIndex = idx + offset
    nextIndex = Math.max(nextIndex, 0)
    nextIndex = Math.min(nextIndex, maskFormat.value.size() - 1)
    focusCellIndex.value = nextIndex
  }

  // Range
  const offsetCellValue = (offset: number) => {
    const [rangeStart, rangeEnd, rangeDefault] = getMaskRange(cellFormat)

    const currentText = inputValue.value.slice(selectionStart.value, selectionEnd.value)
    const currentTextNum = Number(currentText)

    if (Number.isNaN(currentTextNum)) {
      return String(rangeDefault || (offset > 0 ? rangeStart : rangeEnd))
    }

    const num = currentTextNum + offset
    const range = rangeEnd - rangeStart + 1
    return String(rangeStart + ((range + num - rangeStart) % range))
  }

  switch (key) {
    // =============== Remove ===============
    case 'Backspace':
    case 'Delete':
      nextCellText = ''
      nextFillText = cellFormat
      break

    // =============== Arrows ===============
    // Left key
    case 'ArrowLeft':
      nextCellText = ''
      offsetCellIndex(-1)
      break

    // Right key
    case 'ArrowRight':
      nextCellText = ''
      offsetCellIndex(1)
      break

    // Up key
    case 'ArrowUp':
      nextCellText = ''
      nextFillText = offsetCellValue(1)
      break

    // Down key
    case 'ArrowDown':
      nextCellText = ''
      nextFillText = offsetCellValue(-1)
      break

    // =============== Number ===============
    default:
      if (!Number.isNaN(Number(key))) {
        nextCellText = focusCellText.value + key
        nextFillText = nextCellText
      }
      break
  }

  // Update cell text
  if (nextCellText !== null) {
    focusCellText.value = nextCellText

    if (nextCellText.length >= maskCellLen) {
      // Go to next cell
      offsetCellIndex(1)
      focusCellText.value = ''
    }
  }

  // Update the input text
  if (nextFillText !== null) {
    // Replace selection range with `nextCellText`
    const nextFocusValue
      // before
      = inputValue.value.slice(0, selectionStart.value)
      // replace
        + leftPad(nextFillText, maskCellLen)
      // after
        + inputValue.value.slice(selectionEnd.value)
    triggerInputChange(nextFocusValue.slice(0, props.format!.length))
  }

  // Always trigger selection sync after key down
  forceSelectionSyncMark.value = {}
}

// ======================== Format ========================
let rafId: number

watch([
  maskFormat,
  () => props.format,
  focused,
  inputValue,
  focusCellIndex,
  selectionStart,
  selectionEnd,
  forceSelectionSyncMark,
], () => {
  if (!focused.value || !props.format || mouseDown) {
    return
  }

  // Reset with format if not match
  if (!maskFormat.value.match(inputValue.value)) {
    triggerInputChange(props.format)
    return
  }

  // Match the selection range
  getInput()?.setSelectionRange(selectionStart.value, selectionEnd.value)

  // Chrome has the bug anchor position looks not correct but actually correct
  rafId = raf(() => {
    getInput()?.setSelectionRange(selectionStart.value, selectionEnd.value)
  })
}, { flush: 'post' })

onBeforeUnmount(() => {
  raf.cancel(rafId)
})

// ======================== Render ========================
function getWrapperClass() {
  return clsx(
    inputPrefixCls.value,
    {
      [`${inputPrefixCls.value}-active`]: props.active && props.showActiveCls,
      [`${inputPrefixCls.value}-placeholder`]: props.helped,
    },
    props.inputAttrs?.class,
  )
}

/** For an `<input>` as well as for a component, which may not declare any of them */
const mergedInputAttrs = computed(() => {
  // Shared and format listeners replace each other, `v-bind` would merge them
  const listeners = props.format
    ? {
        onFocus: onFormatFocus,
        onBlur: onFormatBlur,
        onKeydown: onFormatKeyDown,
        onMousedown: onFormatMouseDown,
        onMouseup: onFormatMouseUp,
        onPaste: onFormatPaste,
      }
    : {
        onFocus: onSharedFocus,
        onBlur: onSharedBlur,
        onKeydown: onSharedKeyDown,
      }

  return {
    'aria-invalid': props.invalid,
    ...props.inputAttrs,
    'class': clsx(props.inputAttrs?.class, pickerCtx.value.classNames.input) || undefined,
    'autoComplete': props.autoComplete ?? 'off',
    ...listeners,
    'value': inputValue.value,
    'onInput': onInternalChange,
    'style': pickerCtx.value.styles.input,
  }
})
</script>

<template>
  <div ref="holderRef" :class="getWrapperClass()">
    <input v-if="!pickerCtx.input" ref="inputRef" v-bind="mergedInputAttrs">
    <component :is="pickerCtx.input" v-else ref="inputRef" v-bind="mergedInputAttrs" />
    <Icon :icon="suffix" />
    <slot>
      <component :is="emptyNode" />
    </slot>
  </div>
</template>
