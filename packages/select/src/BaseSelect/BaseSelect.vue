<script setup lang="ts">
import type { ScrollTo } from '@v-c/virtual-list'
import type { BaseSelectContextProps } from '../hooks'
import type { DisplayValueType } from '../interface'
import type { BaseSelectProps } from './interface'
import { clsx, isNonNullable, isVueRenderable } from '@v-c/util'
import { getDOM } from '@v-c/util/dist/Dom/findDOMNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { KeyCodeStr } from '@v-c/util/dist/KeyCode'
import pickDefined from '@v-c/util/dist/pickDefined'
import { computed, shallowRef, toRef, useAttrs, watch } from 'vue'
import { useAllowClear, useBaseSelectProvider } from '../hooks'
import useComponents from '../hooks/useComponents'
import useContent from '../hooks/useContent'
import useLock from '../hooks/useLock'
import useOpen, { macroTask } from '../hooks/useOpen'
import useScopeIds from '../hooks/useScopeIds'
import useSelectTriggerControl, { isInside } from '../hooks/useSelectTriggerControl'
import SelectInput from '../SelectInput'
import SelectTrigger from '../SelectTrigger.vue'
import { createPropsContext } from '../utils/contextUtil'
import { getSeparatedContent, isMultiple, isValidCount } from '../utils/valueUtil'
import Polite from './Polite.vue'
import useOptionList from './useOptionList'

defineOptions({ name: 'BaseSelect', inheritAttrs: false })

const props = withDefaults(defineProps<BaseSelectProps>(), {
  showScrollBar: 'optional',
  notFoundContent: 'Not Found',
  showAction: () => [],
  style: undefined,
  showSearch: undefined,
  autoFocus: undefined,
  placeholder: undefined,
  disabled: undefined,
  loading: undefined,
  open: undefined,
  defaultOpen: undefined,
  maxTagPlaceholder: undefined,
  allowClear: undefined,
  prefix: undefined,
  suffixIcon: undefined,
  suffix: undefined,
  clearIcon: undefined,
  removeIcon: undefined,
  popupMatchSelectWidth: undefined,
  autoClearSearchValue: undefined,
})

const attrs = useAttrs()
const renderNode = useRenderNode()
const scopeIdAttrs = useScopeIds()

// ============================== MISC ==============================
const multiple = computed(() => isMultiple(props.mode!))
// ============================== Refs ==============================
const containerRef = shallowRef()
const triggerRef = shallowRef()
const listRef = shallowRef()

/** Used for component focused management */
const focused = shallowRef(false)

// =========================== Imperative ===========================
defineExpose({
  focus: (...args: any) => containerRef.value?.focus?.(...args),
  blur: () => containerRef.value?.blur?.(),
  scrollTo: (arg: ScrollTo) => listRef.value?.scrollTo(arg),
  nativeElement: computed(() => getDOM(containerRef)),
})

// =========================== Components ===========================
const mergedComponents = useComponents(
  toRef(() => props.components),
  toRef(() => props.getInputElement),
  toRef(() => props.getRawInputElement),
)

// ========================== Search Value ==========================
const mergedSearchValue = computed(() => {
  if (props.mode !== 'combobox') {
    return props.searchValue
  }
  const val = props.displayValues?.[0]?.value
  return typeof val === 'string' || typeof val === 'number' ? String(val) : ''
})

// ============================== Open ==============================
// Not trigger `open` when `notFoundContent` is empty
const emptyListContent = computed(() => !isVueRenderable(props.notFoundContent) && props.emptyOptions)
const [rawOpen, mergedOpen, triggerOpen, lockOptions] = useOpen(
  props.defaultOpen || false,
  toRef(() => props.open) as any,
  (openVal) => {
    props.onPopupVisibleChange?.(openVal)
  },
  (nextOpen) => {
    return props.disabled || emptyListContent.value ? false : nextOpen
  },
)

// ============================= Search =============================
const tokenWithEnter = computed(() => {
  const value = props.tokenSeparators
  return typeof value === 'function'
    || (value || []).some((tokenSeparator: string) => ['\n', '\r\n'].includes(tokenSeparator))
})

/**
 * ant-design#57391 / rc-select#1220: when `tokenSeparators` is a
 * function, defer the split decision to the user callback. Otherwise
 * fall back to the static-string-array behaviour via getSeparatedContent.
 */
function splitByTokenSeparators(input: string, end?: number): string[] | null {
  const value = props.tokenSeparators
  if (typeof value === 'function') {
    const tokens = value(input)
    const isUnchanged = Array.isArray(tokens) && tokens.length === 1 && tokens[0] === input
    if (!Array.isArray(tokens) || !tokens.length || isUnchanged) {
      return null
    }
    return typeof end !== 'undefined' ? tokens.slice(0, end) : tokens
  }
  return getSeparatedContent(input, value as string[], end)
}

function onInternalSearch(searchText: string, fromTyping: boolean, isCompositing: boolean) {
  const { maxCount } = props
  if (multiple.value && isValidCount(maxCount) && props.displayValues.length >= maxCount!) {
    return
  }
  let ret = true
  let newSearchText = searchText
  props.onActiveValueChange?.(null)

  const cap = isValidCount(maxCount) ? maxCount! - props.displayValues.length : undefined
  // Check if match the `tokenSeparators`
  const patchLabels: string[] | null = isCompositing ? null : splitByTokenSeparators(searchText, cap)

  // Ignore combobox since it's not split-able
  if (props.mode !== 'combobox' && patchLabels) {
    newSearchText = ''
    props.onSearchSplit?.(patchLabels)

    // Should close when paste finish
    triggerOpen(false)
    // Tell Selector that break next actions
    ret = false
  }

  if (props.onSearch && mergedSearchValue.value !== newSearchText) {
    props.onSearch?.(newSearchText, {
      source: fromTyping ? 'typing' : 'effect',
    })
  }
  // Open if from typing
  if (searchText && fromTyping && ret) {
    triggerOpen(true)
  }
  return ret
}

// Only triggered when menu is closed & mode is tags
// If menu is open, OptionList will take charge
// If mode isn't tags, press enter is not meaningful when you can't see any option
function onInternalSearchSubmit(searchText: string) {
  const { maxCount } = props
  // fix https://github.com/antdv-next/antdv-next/issues/529
  if (multiple.value && isValidCount(maxCount) && props.displayValues.length >= maxCount!) {
    return
  }
  // prevent empty tags from appearing when you click the Enter button
  if (!searchText || !searchText.trim()) {
    return
  }
  props.onSearch?.(searchText, { source: 'submit' })
}

// Clean up search value when the dropdown is closed.
// We use `rawOpen` here to avoid clearing the search input when the dropdown is
// programmatically closed due to `notFoundContent={null}` and no matching options.
// This allows the user to continue typing their search query.
watch(
  rawOpen,
  () => {
    if (!rawOpen.value && !multiple.value && props.mode !== 'combobox') {
      onInternalSearch('', false, false)
    }
  },
  {
    immediate: true,
  },
)

// ============================ Disabled ============================
// Close dropdown & remove focus state when disabled change
watch([() => props.disabled, mergedOpen], () => {
  if (props.disabled) {
    triggerOpen(false)
    focused.value = false
  }
}, {
  immediate: true,
})

// ============================ Keyboard ============================
/**
 * We record input value here to check if can press to clean up by backspace
 * - null: Key is not down, this is reset by key up
 * - true: Search text is empty when first time backspace down
 * - false: Search text is not empty when first time backspace down
 */
const [getClearLock, setClearLock] = useLock()
const keyLockRef = shallowRef(false)

// KeyDown
function onInternalKeyDown(event: KeyboardEvent) {
  const clearLock = getClearLock()
  // React reads the pre-render `mergedOpen` inside the whole event, while
  // Vue refs update synchronously. `SelectInput.onInternalInputKeyDown`
  // runs first on the input element and may already have opened the
  // dropdown via `toggleOpen(true)`, so prefer the open state it recorded
  // before that. This keeps the Enter key that opens the dropdown from
  // being forwarded to OptionList (which would instantly select the
  // active option and close the dropdown again).
  // see https://github.com/antdv-next/antdv-next/issues/594
  const wasOpen = (event as any)._select_open_before !== undefined
    ? (event as any)._select_open_before as boolean
    : mergedOpen.value
  const { key } = event
  const isEnterKey = key === KeyCodeStr.Enter
  const isSpaceKey = key === KeyCodeStr.Space

  // Enter or Space opens dropdown (ARIA combobox: spacebar should open)
  if (isEnterKey || isSpaceKey) {
    // Do not submit form when type in the input; prevent Space from scrolling page.
    const isCombobox = props.mode === 'combobox'
    const isEditable = isCombobox || !!props.showSearch
    if ((isSpaceKey && !isEditable) || (isEnterKey && !isCombobox)) {
      event.preventDefault()
    }
    // We only manage open state here, close logic should handle by list component
    if (!mergedOpen.value) {
      triggerOpen(true)
    }
  }

  setClearLock(!!mergedSearchValue.value)

  // Remove value by `backspace`
  if (
    key === KeyCodeStr.Backspace
    && !clearLock && multiple.value
    && !mergedSearchValue.value
    && props.displayValues.length
  ) {
    const cloneDisplayValues = [...props.displayValues]
    let removedDisplayValue: DisplayValueType | null = null

    for (let i = cloneDisplayValues.length - 1; i >= 0; i -= 1) {
      const current = cloneDisplayValues[i]
      if (!current.disabled) {
        cloneDisplayValues.splice(i, 1)
        removedDisplayValue = current
        break
      }
    }
    if (removedDisplayValue) {
      props.onDisplayValuesChange(cloneDisplayValues, {
        type: 'remove',
        values: [removedDisplayValue],
      })
    }
  }

  // Lock other operations until key up
  if (wasOpen && (!isEnterKey || !keyLockRef.value) && !isSpaceKey) {
    // Lock the Enter key after it is pressed to avoid repeated triggering of the onChange event.
    if (isEnterKey) {
      keyLockRef.value = true
    }
    listRef.value?.onKeyDown?.(event)
  }
  props.onKeyDown?.(event)
}

function onInternalKeyUp(event: KeyboardEvent) {
  if (mergedOpen.value) {
    listRef.value?.onKeyUp?.(event)
  }
  if (event.key === KeyCodeStr.Enter) {
    keyLockRef.value = false
  }
  props.onKeyUp?.(event)
}

// ============================ Selector ============================
function onSelectorRemove(val: DisplayValueType) {
  const newValues = props.displayValues.filter((i: DisplayValueType) => i !== val)

  props.onDisplayValuesChange(newValues, {
    type: 'remove',
    values: [val],
  })
}

function onInputBlur() {
  // Unlock the Enter key after the input blur; otherwise, the Enter key needs to be pressed twice to trigger the correct effect.
  keyLockRef.value = false
}

// ========================== Focus / Blur ==========================
function getSelectElements() {
  return [
    getDOM(containerRef),
    triggerRef.value?.getPopupElement?.(),
  ]
}

// Close when click on non-select element
useSelectTriggerControl(
  getSelectElements,
  // mergedOpen is forced to false when the empty dropdown is hidden.
  // Use the raw open intent so clicking another control still releases it.
  rawOpen,
  triggerOpen,
  computed(() => !!mergedComponents.value.root),
)

// ========================== Focus / Blur ==========================
const internalMouseDownRef = shallowRef(false)

function onInternalFocus(event: FocusEvent) {
  focused.value = true
  if (!props.disabled) {
    // `showAction` should handle `focus` if set
    if (props.showAction?.includes?.('focus')) {
      triggerOpen(true)
    }

    props.onFocus?.(event)
  }
}

function onRootBlur() {
  // Delay close should check the activeElement
  if (rawOpen.value && !internalMouseDownRef.value) {
    triggerOpen(false, {
      cancelFun: () => isInside(getSelectElements(), document.activeElement as HTMLElement),
    })
  }
}

function onInternalBlur(event: FocusEvent) {
  focused.value = false
  if (mergedSearchValue.value) {
    // `tags` mode should move `searchValue` into values
    if (props.mode === 'tags') {
      props.onSearch?.(mergedSearchValue.value, { source: 'submit' })
    }
    else if (props.mode === 'multiple') {
      // `multiple` mode only clean the search value but not trigger event
      props.onSearch?.('', { source: 'blur' })
    }
  }

  onRootBlur()

  if (!props.disabled) {
    props.onBlur?.(event)
  }
}

function onInternalMouseDown(event: MouseEvent) {
  const { target } = event

  const popupElement: HTMLDivElement = triggerRef?.value?.getPopupElement?.()
  // We should give focus back to selector if clicked item is not focusable
  if (popupElement?.contains?.(target as HTMLElement) && triggerOpen) {
    triggerOpen(true)
  }
  props.onMouseDown?.(event)
  internalMouseDownRef.value = true
  macroTask(() => {
    internalMouseDownRef.value = false
  })
}

// ============================ Context =============================
useBaseSelectProvider(shallowRef(createPropsContext<BaseSelectContextProps>(props, {
  notFoundContent: () => props.notFoundContent ?? 'Not Found',
  open: () => mergedOpen.value,
  triggerOpen: () => mergedOpen.value,
  toggleOpen: () => triggerOpen,
  multiple: () => multiple.value,
  lockOptions: () => lockOptions.value,
  rawOpen: () => rawOpen.value,
})))

// ============================= Clear ==============================
function onClearMouseDown() {
  props.onClear?.()
  containerRef.value?.focus?.()
  props.onDisplayValuesChange([], {
    type: 'clear',
    values: props.displayValues,
  })
  onInternalSearch('', false, false)
}
const allowClearConfig = useAllowClear(
  toRef(() => props.prefixCls),
  toRef(() => props.displayValues),
  toRef(() => props.allowClear ?? false),
  toRef(() => props.clearIcon),
  toRef(() => props.disabled ?? false),
  mergedSearchValue,
  toRef(() => props.mode),
)

// ============================= Suffix =============================
const suffixIcon = useContent(
  () => props.suffix ?? props.suffixIcon,
  // Getters, as Vapor calls the function again for what it reads only
  () => ({
    get searchValue() { return mergedSearchValue.value },
    get open() { return mergedOpen.value },
    get focused() { return focused.value },
    get showSearch() { return props.showSearch },
    get loading() { return props.loading },
  }),
)

// =========================== OptionList ===========================
const createOptionList = useOptionList(() => props.OptionList, listRef)

// One node for both, so that the list stays when `popupRender` returns it as it is
function renderPopup() {
  const optionList = createOptionList()
  return props.popupRender ? props.popupRender(optionList) : optionList
}

// ============================= Select =============================
function getClassName() {
  const { prefixCls, className, mode, getInputElement } = props
  return clsx(prefixCls, className, {
    [`${prefixCls}-focused`]: focused.value,
    [`${prefixCls}-multiple`]: multiple.value,
    [`${prefixCls}-single`]: !multiple.value,
    [`${prefixCls}-allow-clear`]: allowClearConfig.value.allowClear,
    [`${prefixCls}-show-arrow`]: isNonNullable(suffixIcon.read()),
    [`${prefixCls}-disabled`]: props.disabled,
    [`${prefixCls}-loading`]: props.loading,
    [`${prefixCls}-open`]: mergedOpen.value,
    // Only works in `combobox`
    [`${prefixCls}-customize-input`]: mode === 'combobox' && typeof getInputElement === 'function' && mergedComponents.value.input,
    [`${prefixCls}-show-search`]: props.showSearch,
  })
}

function getInputAttrs() {
  // The slot below only updates with what it has read, and spreading empty `attrs` reads nothing
  void attrs.class
  const { title, onMouseEnter, onMouseLeave, onClick } = props
  return { ...scopeIdAttrs, ...attrs, ...pickDefined({ title, onMouseEnter, onMouseLeave, onClick }) }
}

// Used for raw custom input trigger
function onTriggerVisibleChange(newOpen: boolean) {
  triggerOpen(newOpen)
}
</script>

<template>
  <Polite :visible="focused && !mergedOpen" :values="displayValues" />
  <SelectTrigger
    ref="triggerRef"
    :disabled="disabled ?? false"
    :prefix-cls="prefixCls"
    :visible="mergedOpen"
    :animation="animation"
    :transition-name="transitionName"
    :popup-style="popupStyle"
    :popup-class-name="popupClassName"
    :direction="direction"
    :popup-match-select-width="popupMatchSelectWidth"
    :popup-align="popupAlign"
    :placement="placement"
    :builtin-placements="builtinPlacements"
    :get-popup-container="getPopupContainer"
    :empty="emptyOptions"
    :on-popup-visible-change="mergedComponents.root ? onTriggerVisibleChange : null"
    :on-popup-mouse-down="onInternalMouseDown"
    :on-popup-blur="onRootBlur"
  >
    <SelectInput
      v-bind="getInputAttrs()"
      ref="containerRef"
      :prefix-cls="prefixCls"
      :class-name="getClassName()"
      :style="style"
      :focused="focused"
      :prefix="prefix"
      :suffix="suffixIcon.getContent()"
      :clear-icon="allowClearConfig.clearIcon"
      :clear-label="allowClearConfig.label"
      :clear-tab-index="allowClearConfig.tabIndex"
      :remove-icon="removeIcon"
      :multiple="multiple"
      :mode="mode"
      :display-values="displayValues"
      :placeholder="placeholder"
      :search-value="mergedSearchValue"
      :active-value="activeValue"
      :auto-focus="autoFocus"
      :auto-complete="autoComplete"
      :max-length="maxLength"
      :on-search="onInternalSearch"
      :on-search-submit="onInternalSearchSubmit"
      :on-input-blur="onInputBlur"
      :on-input-key-down="onInputKeyDown"
      :on-focus="onInternalFocus"
      :on-blur="onInternalBlur"
      :on-clear-mouse-down="onClearMouseDown"
      :on-key-down="onInternalKeyDown"
      :on-key-up="onInternalKeyUp"
      :on-selector-remove="onSelectorRemove"
      :token-with-enter="tokenWithEnter"
      :on-mouse-down="onInternalMouseDown"
      :components="mergedComponents"
    />
    <template #popup>
      <component :is="renderNode(renderPopup)" />
    </template>
  </SelectTrigger>
</template>
