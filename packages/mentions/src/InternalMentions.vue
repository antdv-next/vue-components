<script setup lang="ts">
import type { TextAreaRef } from '@v-c/textarea'
import type { CSSProperties } from 'vue'
import type { DataDrivenOptionProps, InternalMentionsProps, OptionProps } from './interface'
import TextArea from '@v-c/textarea'
import { clsx, KeyCode, useId } from '@v-c/util'
import { computed, normalizeStyle, shallowRef, toRaw, toRef, useAttrs, watch } from 'vue'
import { useUnstableContext } from './context'
import useEffectState from './hooks/useEffectState'
import KeywordTrigger from './KeywordTrigger.vue'
import { useMentionsProvider } from './MentionsContext'
import {
  filterOption as defaultFilterOption,
  validateSearch as defaultValidateSearch,
  getBeforeSelectionText,
  getLastMeasureIndex,
  keepEqualOptions,
  replaceWithMeasure,
  setInputSelection,
} from './util'

/** The textarea and what it is measured with. `Mentions` renders the element around them. */
defineOptions({ name: 'VMentions', inheritAttrs: false })

const props = withDefaults(defineProps<InternalMentionsProps>(), {
  prefix: '@',
  prefixCls: 'vc-mentions',
  split: ' ',
  notFoundContent: 'Not Found',
  rows: 1,
  disabled: undefined,
  autoSize: undefined,
  allowClear: undefined,
  suffix: undefined,
  hidden: undefined,
  readOnly: undefined,
  autoFocus: undefined,
  changeOnComposing: undefined,
  silent: undefined,
  filterOption: undefined,
})

const attrs = useAttrs()

const mergedPrefix = toRef(() => {
  const { prefix } = props
  return Array.isArray(prefix) ? prefix : [prefix]
})

// =============================== Refs ===============================
const textareaRef = shallowRef<TextAreaRef>()
const measureRef = shallowRef<HTMLDivElement>()

const getTextArea = () => textareaRef.value?.resizableTextArea?.textArea

defineExpose({
  focus: () => textareaRef.value?.focus?.(),
  blur: () => textareaRef.value?.blur?.(),
  textarea: toRef(getTextArea),
})

// ============================== State ===============================
const measuring = shallowRef(false)
const measureText = shallowRef('')
const measurePrefix = shallowRef('')
const measureLocation = shallowRef(0)
const activeIndex = shallowRef(0)
function setActiveIndex(index: number) {
  activeIndex.value = index
}

// ================================ Id ================================
const uniqueKey = useId(props.id)

// ============================== Value ===============================
const mergedValue = shallowRef(props.value ?? '')
watch(
  () => props.value,
  () => {
    mergedValue.value = props.value ?? ''
  },
)

// =============================== Open ===============================
const { open } = useUnstableContext()

watch(
  measuring,
  () => {
    // Sync measure div top with textarea for rc-trigger usage
    if (measuring.value && measureRef.value) {
      measureRef.value.scrollTop = getTextArea()!.scrollTop
    }
  },
  {
    immediate: true,
  },
)
const mergedMeasuringInfo = computed<readonly [boolean, string, string, number]>(() => {
  if (open?.value) {
    for (let i = 0; i < mergedPrefix.value.length; i += 1) {
      const curPrefix = mergedPrefix.value[i]
      const index = mergedValue.value.lastIndexOf(curPrefix)
      if (index >= 0) {
        return [true, '', curPrefix, index]
      }
    }
  }
  return [measuring.value, measureText.value, measurePrefix.value, measureLocation.value]
})
const mergedMeasuring = toRef(() => mergedMeasuringInfo.value[0])
const mergedMeasureText = toRef(() => mergedMeasuringInfo.value[1])
const mergedMeasurePrefix = toRef(() => mergedMeasuringInfo.value[2])
const mergedMeasureLocation = toRef(() => mergedMeasuringInfo.value[3])

// ============================== Option ==============================
// The watch below reads the options in setup, where slots must not be called
const isRendered = shallowRef(false)
const childrenOptions = toRef(() => isRendered.value ? props.slotOptions.data.value : [])

function getOptions(targetMeasureText: string) {
  let list
  const options = props.options ?? []
  const filterOption = props.filterOption ?? defaultFilterOption

  if (options.length > 0) {
    list = options.map(item => ({
      ...item,
      key: `${item?.key ?? item.value}-${uniqueKey}`,
    }))
  }
  else {
    list = childrenOptions.value.map((option): DataDrivenOptionProps => ({
      ...option,
      key: `${option.key || option.value}-${uniqueKey}`,
    }))
  }

  return list.filter((option: OptionProps) => {
    /** Return all result if `filterOption` is false. */
    if (filterOption === false) {
      return true
    }
    return filterOption(targetMeasureText, option)
  })
}

const mergedOptions = computed<DataDrivenOptionProps[]>(prev => keepEqualOptions(getOptions(mergedMeasureText.value), prev))

// Walk options skipping disabled ones; return -1 if none enabled.
function getEnabledActiveIndex(index: number, offset: 1 | -1 = 1): number {
  const optionLen = mergedOptions.value.length
  if (optionLen === 0) {
    return -1
  }
  for (let i = 0; i < optionLen; i += 1) {
    const current = (index + i * offset + optionLen) % optionLen
    if (!mergedOptions.value[current]?.disabled) {
      return current
    }
  }
  return -1
}

// When options change during measuring, ensure activeIndex still points
// to a valid enabled option.
watch([mergedMeasuring, () => mergedMeasuring.value && mergedOptions.value], () => {
  if (!mergedMeasuring.value) {
    return
  }
  const current = mergedOptions.value[activeIndex.value]
  if (!current || current.disabled) {
    const next = getEnabledActiveIndex(0)
    if (next !== activeIndex.value) {
      activeIndex.value = next
    }
  }
})

// ============================= Measure ==============================
// Mark that we will reset input selection to target position when user select option
const onSelectionEffect = useEffectState()

function startMeasure(
  nextMeasureText: string,
  nextMeasurePrefix: string,
  nextMeasureLocation: number,
) {
  measuring.value = true
  measureText.value = nextMeasureText
  measurePrefix.value = nextMeasurePrefix
  measureLocation.value = nextMeasureLocation
  activeIndex.value = getEnabledActiveIndex(0)
}

function stopMeasure(callback?: VoidFunction) {
  measuring.value = false
  measureLocation.value = 0
  measureText.value = ''
  onSelectionEffect(callback)
}

// ============================== Change ==============================
function triggerChange(nextValue: string) {
  mergedValue.value = nextValue
  props.onChange?.(nextValue)
}

function onInternalChange(e: any) {
  triggerChange(e.target.value)
}

function selectOption(option?: OptionProps) {
  if (!option || option.disabled) {
    return
  }
  const { value: mentionValue = '' } = option
  const textArea = getTextArea()!
  const { text, selectionLocation } = replaceWithMeasure(mergedValue.value, {
    measureLocation: mergedMeasureLocation.value,
    targetText: mentionValue,
    prefix: mergedMeasurePrefix.value,
    selectionStart: textArea.selectionStart,
    split: props.split!,
  })
  triggerChange(text)
  stopMeasure(() => {
    // We need restore the selection position
    setInputSelection(textArea, selectionLocation)
  })

  props.onSelect?.(option, mergedMeasurePrefix.value)
}

// ============================= KeyEvent =============================
// Check if hit the measure keyword
function onInternalKeyDown(event: KeyboardEvent) {
  const { which } = event
  props.onKeydown?.(event)
  // Skip if not measuring
  if (!mergedMeasuring.value) {
    return
  }
  if (which === KeyCode.UP || which === KeyCode.DOWN) {
    const optionLen = mergedOptions.value.length
    if (optionLen === 0) {
      event.preventDefault()
      return
    }
    const offset = which === KeyCode.UP ? -1 : 1
    const nextIndex = getEnabledActiveIndex(activeIndex.value + offset, offset)
    if (nextIndex !== -1) {
      activeIndex.value = nextIndex
    }
    event.preventDefault()
  }
  else if (which === KeyCode.ESC) {
    stopMeasure()
  }
  else if (which === KeyCode.ENTER) {
    // Measure hit
    event.preventDefault()
    // loading skip
    if (props.silent) {
      return
    }

    if (!mergedOptions.value.length) {
      stopMeasure()
      return
    }

    let currentIndex = activeIndex.value
    let option = mergedOptions.value[currentIndex]
    if (!option || option.disabled) {
      currentIndex = getEnabledActiveIndex(0)
      if (currentIndex === -1) {
        stopMeasure()
        return
      }
      activeIndex.value = currentIndex
      option = mergedOptions.value[currentIndex]
    }
    selectOption(option)
  }
}

/**
 * When to start measure:
 * 1. When user press `prefix`
 * 2. When measureText !== prevMeasureText
 *  - If measure hit
 *  - If measuring
 *
 * When to stop measure:
 * 1. Selection is out of range
 * 2. Contains `space`
 * 3. ESC or select one
 */
function onInternalKeyUp(event: KeyboardEvent) {
  const { key, which } = event
  const target = event.target as HTMLTextAreaElement
  const selectionStartText = getBeforeSelectionText(target)
  const { location: measureIndex, prefix: nextMeasurePrefix } = getLastMeasureIndex(selectionStartText, mergedPrefix.value)

  // If the client implements an onKeyUp handler, call it
  props.onKeyup?.(event)
  // Skip if match the white key list
  if (
    [KeyCode.ESC, KeyCode.UP, KeyCode.DOWN, KeyCode.ENTER].includes(which)
  ) {
    return
  }
  if (measureIndex !== -1) {
    const nextMeasureText = selectionStartText.slice(
      measureIndex + nextMeasurePrefix.length,
    )
    const validateSearchFn
      = typeof props.validateSearch === 'function' ? props.validateSearch : defaultValidateSearch
    const validateMeasure: boolean = validateSearchFn(nextMeasureText, props.split!)
    const matchOption = !!getOptions(nextMeasureText).length

    if (validateMeasure) {
      // adding AltGraph also fort azert keyboard
      if (
        key === nextMeasurePrefix
        || key === 'Shift'
        || which === KeyCode.ALT
        || key === 'AltGraph'
        || mergedMeasuring.value
        || (nextMeasureText !== mergedMeasureText.value && matchOption)
      ) {
        startMeasure(nextMeasureText, nextMeasurePrefix, measureIndex)
      }
    }
    else if (mergedMeasuring.value) {
      // Stop if measureText is invalidate
      stopMeasure()
    }
    /**
     * We will trigger `onSearch` to developer since they may use for async update.
     * If met `space` means user finished searching.
     */
    const onSearch = props.onSearch
    if (onSearch && validateMeasure) {
      onSearch(nextMeasureText, nextMeasurePrefix)
    }
  }
  else if (mergedMeasuring.value) {
    stopMeasure()
  }
}

function onInternalPressEnter(event: KeyboardEvent) {
  if (!mergedMeasuring.value) {
    props.onPressEnter?.(event)
  }
}
// ============================ Focus Blur ============================
// Only read by handlers, so these need no ref
let isFocus = false
let focusTimer: number | undefined

function onInternalFocus(event?: FocusEvent) {
  window.clearTimeout(focusTimer)
  if (!isFocus && event) {
    props.onFocus?.(event)
  }
  isFocus = true
}

function onInternalBlur(event?: any) {
  focusTimer = window.setTimeout(() => {
    isFocus = false
    stopMeasure()
    props.onBlur?.(event)
  }, 0)
}

// ============================= Context ==============================
useMentionsProvider({
  get notFoundContent() {
    return props.notFoundContent
  },
  get activeIndex() {
    return activeIndex.value
  },
  setActiveIndex,
  selectOption,
  onFocus: () => onInternalFocus(),
  onBlur: () => onInternalBlur(),
  onScroll: (event) => {
    props.onPopupScroll?.(event)
  },
})

// ============================== Render ==============================
/** What `TextArea` takes as well, besides what is bound to it in the template. */
const TEXTAREA_PROPS: PropertyKey[] = [
  'id',
  'autoFocus',
  'disabled',
  'autoSize',
  'onInput',
  'onResize',
  'count',
  'maxLength',
  'hidden',
  'readOnly',
  'placeholder',
  'valueModifiers',
  'changeOnComposing',
]

// The Virtual DOM renders again for every changed prop anyway, and tracking them would queue
// one more job each time. In Vapor there is nothing raw, and this is `props`.
const rawProps = toRaw(props)

/** Comes first in the template, as the options may be read from the children after it. */
function getTextAreaProps() {
  props.slotOptions.activate()
  isRendered.value = true

  const { class: _class, style: _style, ...textAreaProps } = attrs as Record<string, any>
  // In the order they were passed, so that the attributes keep it
  Object.keys(rawProps).forEach((key) => {
    const value = TEXTAREA_PROPS.includes(key) ? (rawProps as any)[key] : undefined
    if (value !== undefined) {
      textAreaProps[key] = value
    }
  })
  textAreaProps.rows = rawProps.rows
  return textAreaProps
}

/** The textarea is what the handle of `<Mentions style="resize: none">` shows on. */
function getStyles() {
  const { styles } = rawProps
  const resize = styles?.textarea?.resize ?? (normalizeStyle([attrs.style]) as CSSProperties).resize
  return {
    ...styles,
    textarea: resize === undefined ? styles?.textarea : { ...styles?.textarea, resize },
  }
}

const emptyNode = null
</script>

<!-- Any space or line break around the texts would move the prefix, and the popup with it. -->
<!-- eslint-disable vue/multiline-html-element-content-newline -->
<template>
  <TextArea
    v-bind="getTextAreaProps()"
    ref="textareaRef"
    :class-names="{ textarea: rawProps.classNames?.textarea }"
    :styles="getStyles()"
    :value="mergedValue"
    :on-change="onInternalChange"
    :on-keydown="onInternalKeyDown"
    :on-keyup="onInternalKeyUp"
    :on-press-enter="onInternalPressEnter"
    :on-focus="onInternalFocus"
    :on-blur="onInternalBlur"
  />
  <div v-if="mergedMeasuring" ref="measureRef" :class="`${rawProps.prefixCls}-measure`">{{ mergedValue.slice(0, mergedMeasureLocation) }}<KeywordTrigger
    :prefix-cls="rawProps.prefixCls"
    :transition-name="rawProps.transitionName"
    :placement="rawProps.placement"
    :direction="rawProps.direction"
    :options="mergedOptions"
    :get-popup-container="rawProps.getPopupContainer"
    :popup-class-name="clsx(rawProps.popupClassName, rawProps.classNames?.popup)"
    :popup-style="rawProps.styles?.popup"
    :popup-render="rawProps.popupRender"
  ><span>{{ mergedMeasurePrefix }}</span></KeywordTrigger>{{ mergedValue.slice(mergedMeasureLocation + mergedMeasurePrefix.length) }}</div>
  <component :is="emptyNode" v-else />
</template>
