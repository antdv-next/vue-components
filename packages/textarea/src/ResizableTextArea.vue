<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { TextAreaProps } from './interface'
import { useResizeObserver } from '@v-c/resize-observer'
import { clsx } from '@v-c/util'
import raf from '@v-c/util/dist/raf'
import { computed, nextTick, onUnmounted, shallowRef, toRaw, useAttrs, watch } from 'vue'
import assignProps from './assignProps'
import calculateAutoSizeStyle from './calculateNodeHeight'

defineOptions({ name: 'ResizableTextArea', inheritAttrs: false })

const props = withDefaults(defineProps<TextAreaProps>(), {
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

// `count` and `changeOnComposing` are no attributes, but have always been set
const NATIVE_PROPS: (keyof TextAreaProps)[] = ['placeholder', 'autoFocus', 'count', 'changeOnComposing', 'onKeydown', 'onKeyup', 'onFocus', 'onBlur']

const RESIZE_START = 0 as const
const RESIZE_MEASURING = 1 as const
const RESIZE_STABLE = 2 as const

type ResizeState
  = | typeof RESIZE_START
    | typeof RESIZE_MEASURING
    | typeof RESIZE_STABLE

const attrs = useAttrs()

// For what is only read to render, which the Virtual DOM does for every changed prop anyway.
// In Vapor there is nothing raw. A function, as the template would ask the props if they are a ref.
const rawProps = toRaw(props)
const getProps = () => rawProps

// =============================== Value ================================
const internalValue = shallowRef(props.value ?? props.defaultValue ?? '')
watch(
  () => props.value,
  () => {
    internalValue.value = props.value
  },
)
const mergedValue = computed(() => internalValue.value ?? '')

function onInternalInput(e: Event) {
  if (props.value === undefined) {
    internalValue.value = (e.target as HTMLTextAreaElement).value
  }
  props.onInput?.(e as any)
  if (!props.valueModifiers?.lazy) {
    props.onChange?.(e as any)
  }
}

function onInternalChange(e: Event) {
  if (props.valueModifiers?.lazy) {
    props.onChange?.(e as any)
  }
}

// ================================ Ref =================================
const textareaRef = shallowRef<HTMLTextAreaElement>()
defineExpose({
  textArea: textareaRef,
})

// ============================== AutoSize ==============================
const minRows = computed(() => typeof props.autoSize === 'object' ? props.autoSize?.minRows : undefined)
const maxRows = computed(() => typeof props.autoSize === 'object' ? props.autoSize?.maxRows : undefined)

// =============================== Resize ===============================
const resizeState = shallowRef<ResizeState>(RESIZE_STABLE)
const autoSizeStyle = shallowRef<CSSProperties>({})
function startResize() {
  resizeState.value = RESIZE_START
}

const needAutoSize = computed(() => !!props.autoSize)

// Change to trigger resize measure
watch(
  [
    () => props.value,
    minRows,
    maxRows,
    needAutoSize,
  ],
  async () => {
    await nextTick()
    if (needAutoSize.value) {
      startResize()
    }
  },
  {
    immediate: true,
    flush: 'post',
  },
)

watch(
  [resizeState, textareaRef],
  () => {
    if (!textareaRef.value) {
      return
    }
    if (resizeState.value === RESIZE_START) {
      resizeState.value = RESIZE_MEASURING
    }
    else if (resizeState.value === RESIZE_MEASURING) {
      const textareaStyles = calculateAutoSizeStyle(
        textareaRef.value,
        false,
        minRows.value,
        maxRows.value,
      )

      // Safari has bug that text will keep break line on text cut when it's prev is break line.
      // ZombieJ: This not often happen. So we just skip it.
      // const { selectionStart, selectionEnd, scrollTop } = textareaRef.current;
      // const { value: tmpValue } = textareaRef.current;
      // textareaRef.current.value = '';
      // textareaRef.current.value = tmpValue;

      // if (document.activeElement === textareaRef.current) {
      //   textareaRef.current.scrollTop = scrollTop;
      //   textareaRef.current.setSelectionRange(selectionStart, selectionEnd);
      // }
      resizeState.value = RESIZE_STABLE
      autoSizeStyle.value = textareaStyles
    }
    else {
      // https://github.com/react-component/textarea/pull/23
      // Firefox has blink issue before but fixed in latest version.
    }
  },
)

// We lock resize trigger by raf to avoid Safari warning
let resizeRaf: number | undefined
function cleanRaf() {
  raf.cancel(resizeRaf!)
}

function onInternalResize(size: { width: number, height: number }) {
  if (resizeState.value === RESIZE_STABLE) {
    props.onResize?.(size)
    if (props.autoSize) {
      cleanRaf()
      resizeRaf = raf(() => {
        startResize()
      })
    }
  }
}
onUnmounted(cleanRaf)

useResizeObserver(
  computed(() => !!(props.autoSize || props.onResize)),
  textareaRef,
  onInternalResize,
)

// =============================== Render ===============================
const nativeAttrs = computed(() => {
  // Reading a key is what tracks `attrs` in the Virtual DOM, listing them is not
  const { class: _class, style: _style, readonly: _readonly, ...restAttrs } = attrs
  assignProps(restAttrs, props, NATIVE_PROPS)
  // Set as a DOM property only, so SSR does not render a `defaultvalue` attribute
  if (props.defaultValue !== undefined)
    restAttrs['.defaultValue'] = props.defaultValue
  return restAttrs
})

/** `:value` in the template would replace what was typed before the textarea is hydrated. */
function getNativeProps() {
  return { ...nativeAttrs.value, value: mergedValue.value }
}

function getClass() {
  const { prefixCls, disabled } = rawProps
  return clsx(prefixCls, attrs.class as string, { [`${prefixCls}-disabled`]: disabled })
}

function getStyle(): any {
  return [
    attrs.style,
    needAutoSize.value ? autoSizeStyle.value : null,
    resizeState.value === RESIZE_STABLE ? null : { overflowY: 'hidden', overflowX: 'hidden' },
  ]
}
</script>

<template>
  <textarea
    v-bind="getNativeProps()"
    ref="textareaRef"
    :readonly="($attrs.readonly ?? getProps().readOnly) as boolean"
    :style="getStyle()"
    :class="getClass()"
    :disabled="getProps().disabled"
    @input="onInternalInput"
    @change="onInternalChange"
  />
</template>
