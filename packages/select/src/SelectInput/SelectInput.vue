<script setup lang="ts">
import type { InputRef, SelectInputProps } from './interface'
import { clsx, isVueRenderable } from '@v-c/util'
import { getDOM } from '@v-c/util/dist/Dom/findDOMNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import KeyCode, { KeyCodeStr } from '@v-c/util/dist/KeyCode'
import omit from '@v-c/util/dist/omit'
import { computed, isVNode, shallowRef, useAttrs } from 'vue'
import useBaseProps from '../hooks/useBaseProps'
import useContent from '../hooks/useContent'
import { createPropsContext } from '../utils/contextUtil'
import { isValidateOpenKey } from '../utils/keyUtil'
import SelectContent from './Content'
import { useSelectInputProvider } from './context'
import CustomNode from './CustomNode'

defineOptions({ name: 'SelectInput', inheritAttrs: false })

const props = withDefaults(defineProps<SelectInputProps>(), {
  prefix: undefined,
  suffix: undefined,
  clearIcon: undefined,
  removeIcon: undefined,
  multiple: undefined,
  placeholder: undefined,
  autoClearSearchValue: undefined,
  autoFocus: undefined,
  tokenWithEnter: undefined,
  style: undefined,
  focused: undefined,
})

const DEFAULT_OMIT_PROPS = [
  'value',
  'onChange',
  'removeIcon',
  'placeholder',
  'maxTagCount',
  'maxTagTextLength',
  'maxTagPlaceholder',
  'choiceTransitionName',
  'onInputKeyDown',
  'onPopupScroll',
  'tabIndex',
  'activeValue',
  'autoComplete',
  'onSelectorRemove',
  'focused',
]

/** The element has its own listeners for these. */
const ELEMENT_EVENTS = [
  'onFocus',
  'onBlur',
  'onFocusin',
  'onFocusout',
  'onKeydown',
  'onKeyup',
  'onMousedown',
]

const ELEMENT_OMIT_PROPS = [...DEFAULT_OMIT_PROPS, ...ELEMENT_EVENTS]

function mergeVNodeProps(originProps: Record<string, any>, nextProps: Record<string, any>) {
  const mergedProps = { ...originProps, ...nextProps }

  Object.keys(originProps).forEach((key) => {
    const originVal = originProps[key]
    const nextVal = nextProps[key]

    if (typeof originVal === 'function' && typeof nextVal === 'function') {
      mergedProps[key] = (...args: any[]) => {
        nextVal(...args)
        originVal(...args)
      }
    }
  })

  return mergedProps
}

const attrs = useAttrs()
const renderNode = useRenderNode()
const baseProps = useBaseProps()
const emptyNode = null

const rootRef = shallowRef<any>()
const inputRef = shallowRef<InputRef>()

let customRoot: any
function setCustomRoot(node: any) {
  // In Vapor the next one may be there before the last one is gone
  if (node)
    rootRef.value = customRoot = node
  else if (rootRef.value === customRoot)
    rootRef.value = undefined
}

// Handle keyboard events similar to original Selector
function onInternalInputKeyDown(event: KeyboardEvent) {
  const { keyCode } = event
  const triggerOpen = !!baseProps.value?.triggerOpen

  // Vue refs update synchronously (unlike React state which keeps the
  // pre-render value inside the same event). Record the open state before
  // `toggleOpen(true)` below so that `BaseSelect.onInternalKeyDown` (which
  // receives this same bubbled event later) can tell whether the dropdown
  // was open BEFORE this keydown. Otherwise the Enter key that opens the
  // dropdown would immediately be forwarded to OptionList and select the
  // active option, closing the dropdown again.
  // see https://github.com/antdv-next/antdv-next/issues/594
  if ((event as any)._select_open_before === undefined) {
    (event as any)._select_open_before = triggerOpen
  }

  // Compatible with multiple lines in TextArea
  const isTextAreaElement = inputRef.value?.input instanceof HTMLTextAreaElement

  // Prevent default behavior for up/down arrows when dropdown is open
  if (!isTextAreaElement && triggerOpen && (keyCode === KeyCode.UP || keyCode === KeyCode.DOWN)) {
    event.preventDefault()
  }

  // Call the original onInputKeyDown callback
  props.onInputKeyDown?.(event)

  // Move within the text box for TextArea
  if (
    isTextAreaElement
    && !baseProps.value?.triggerOpen
    && [KeyCode.UP, KeyCode.DOWN, KeyCode.LEFT, KeyCode.RIGHT].includes(keyCode)
  ) {
    return
  }

  // Open dropdown when a valid open key is pressed
  const isModifier = event.ctrlKey || event.altKey || event.metaKey
  if (!isModifier && isValidateOpenKey(keyCode)) {
    baseProps.value?.toggleOpen?.(true)
  }
}

// ====================== Refs ======================
defineExpose({
  focus: (options?: FocusOptions) => {
    // Focus the inner input if available, otherwise fall back to root div.
    (inputRef.value?.input || rootRef.value)?.focus?.(options)
  },
  blur: () => {
    (inputRef.value?.input || rootRef.value)?.blur?.()
  },
  nativeElement: computed(() => getDOM(rootRef.value) as HTMLDivElement | undefined),
})

// ====================== Open ======================
function onInternalMouseDown(event: MouseEvent) {
  const { disabled, triggerOpen, showSearch, toggleOpen } = baseProps.value ?? {}
  const { multiple, mode } = props

  if (!disabled) {
    const inputDOM = getDOM(inputRef.value?.input)

    // https://github.com/ant-design/ant-design/issues/56002
    // Tell `useSelectTriggerControl` to ignore this event
    // When icon is dynamic render, the parentNode will miss
    // so we need to mark the event directly
    ;(event as any)._ori_target = inputDOM

    const isClickOnInput = inputDOM === event.target || (inputDOM as HTMLElement | undefined)?.contains(event.target as Node)

    if (inputDOM && !isClickOnInput) {
      event.preventDefault()
    }

    // Check if we should prevent closing when clicking on selector
    // Don't close if: open && not multiple && (combobox mode || showSearch)
    const shouldPreventCloseOnSingle = triggerOpen && !multiple && (mode === 'combobox' || showSearch)
    const shouldPreventCloseOnMultipleInput = triggerOpen && multiple && isClickOnInput
    const shouldPreventClose = shouldPreventCloseOnSingle || shouldPreventCloseOnMultipleInput

    if (!(event as any)._select_lazy) {
      inputRef.value?.input?.focus?.()

      // Only toggle open if we should not prevent close
      if (!shouldPreventClose) {
        toggleOpen?.()
      }
    }
    else if (triggerOpen && !multiple) {
      // Lazy should also close when click clear icon in single select.
      toggleOpen?.(false)
    }
  }

  props.onMouseDown?.(event)
}

// ===================== Clear ======================
// Clearing happens on click so it works for both pointer and keyboard activation
function onInternalClearMouseDown(event: MouseEvent) {
  // Keep focus on the input and mark the native event so the root
  // `onInternalMouseDown` handler does not open the dropdown.
  // This must run on mousedown because the root handler fires
  // before the button's onClick.
  event.preventDefault()
  ;(event as any)._select_lazy = true
}

// The clear button lives inside the select root, whose `onKeydown` treats
// Enter/Space as "open the dropdown" and calls `preventDefault` on them.
// That would cancel the native button activation, so keyboard users would
// never get the `click` event which performs the clear. Keep the activation
// keys scoped to the button itself.
function onClearKeydown(event: KeyboardEvent) {
  if (event.key === KeyCodeStr.Enter || event.key === KeyCodeStr.Space) {
    event.stopPropagation()
  }
}

// =================== Context ===================
// The props with the wrapped callback
useSelectInputProvider(shallowRef(createPropsContext(props, {
  onInputKeyDown: () => onInternalInputKeyDown,
})))

// ===================== Render =====================
const prefixNode = useContent(() => props.prefix)
const suffixNode = useContent(() => props.suffix)

function getRootProps() {
  const { root } = props.components
  const domProps = omit({
    ...attrs,
    onFocus: props.onFocus,
    onBlur: props.onBlur,
    onFocusin: props.onFocus,
    onFocusout: props.onBlur,
    onKeydown: props.onKeyDown,
    onKeyup: props.onKeyUp,
    onMousedown: props.onMouseDown,
  } as Record<string, any>, DEFAULT_OMIT_PROPS)
  return isVNode(root) ? mergeVNodeProps(root.props ?? {}, domProps) : domProps
}

function getSuffixClass() {
  const { prefixCls } = props
  const { loading, classNames } = baseProps.value ?? {}
  return clsx(`${prefixCls}-suffix`, { [`${prefixCls}-suffix-loading`]: loading }, classNames?.suffix)
}
</script>

<template>
  <CustomNode v-if="components?.root" :node="components.root" :bind="getRootProps()" :set-ref="setCustomRoot" />
  <div
    v-else
    v-bind="omit($attrs, ELEMENT_OMIT_PROPS)"
    ref="rootRef"
    :class="className"
    :style="style"
    @mousedown="onInternalMouseDown"
    @keydown="onKeyDown?.($event)"
    @keyup="onKeyUp?.($event)"
    @focusin="onFocus?.($event)"
    @focusout="onBlur?.($event)"
  >
    <div v-if="prefixNode.hasContent()" :class="clsx(`${prefixCls}-prefix`, baseProps?.classNames?.prefix)" :style="baseProps?.styles?.prefix">
      <component :is="prefixNode.getNode()" />
    </div>
    <component :is="emptyNode" v-else />

    <SelectContent ref="inputRef" />

    <div v-if="suffixNode.hasContent()" :class="getSuffixClass()" :style="baseProps?.styles?.suffix">
      <component :is="suffixNode.getNode()" />
    </div>
    <component :is="emptyNode" v-else />

    <button
      v-if="isVueRenderable(clearIcon)"
      type="button"
      :aria-label="clearLabel"
      :tabindex="clearTabIndex"
      :class="clsx(`${prefixCls}-clear`, baseProps?.classNames?.clear)"
      :style="baseProps?.styles?.clear"
      @mousedown="onInternalClearMouseDown"
      @keydown="onClearKeydown"
      @click="onClearMouseDown?.($event)"
    >
      <component :is="renderNode(clearIcon)" />
    </button>
    <component :is="emptyNode" v-else />

    <component :is="renderNode($slots.default)" />
  </div>
</template>
