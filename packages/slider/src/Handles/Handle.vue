<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { RenderProps } from '../interface'
import { classNames as cls } from '@v-c/util'
import KeyCode from '@v-c/util/dist/KeyCode'
import { computed, shallowRef, useAttrs } from 'vue'
import { useInjectSlider } from '../context'
import { getDirectionStyle, getIndex } from '../util'
import useHandleContent from './useHandleContent'

defineOptions({ name: 'Handle', inheritAttrs: false })

const props = defineProps<{
  prefixCls: string
  value: number
  /** `null` for the one of `activeHandleRender`, which is not a real handle */
  valueIndex: number | null
  dragging: boolean
  draggingDelete: boolean
  render?: (props: RenderProps) => any
  mock?: boolean
}>()

const emit = defineEmits<{
  focus: [e: FocusEvent, index: number]
  mouseenter: [e: MouseEvent, index: number]
  startMove: [e: MouseEvent | TouchEvent, index: number]
  delete: [index: number]
  offsetChange: [value: number | 'min' | 'max', index: number]
  changeComplete: []
}>()

const attrs = useAttrs()
const sliderContext = useInjectSlider()

const handleNodeRef = shallowRef<HTMLElement>()

const mergedDisabled = computed(() => {
  const { disabled, isHandleDisabled } = sliderContext.value
  return disabled || isHandleDisabled(props.valueIndex ?? 0)
})

// ============================ Events ============================
function onInternalStartMove(e: MouseEvent | TouchEvent) {
  // rc-slider#1069: a single handle can be disabled even when the
  // slider-wide `disabled` flag is false. Check both before moving.
  if (mergedDisabled.value) {
    e.stopPropagation()
    return
  }
  emit('startMove', e, props.valueIndex!)
}

function onInternalFocus(e: FocusEvent) {
  emit('focus', e, props.valueIndex!)
}

function onInternalMouseEnter(e: MouseEvent) {
  emit('mouseenter', e, props.valueIndex!)
}

// =========================== Keyboard ===========================
function onKeyDown(e: KeyboardEvent) {
  const { keyboard, direction } = sliderContext.value
  if (!mergedDisabled.value && keyboard) {
    let offset: number | 'min' | 'max' | null = null

    // Change the value
    switch (e.which || e.keyCode) {
      case KeyCode.LEFT:
        offset = direction === 'ltr' || direction === 'btt' ? -1 : 1
        break

      case KeyCode.RIGHT:
        offset = direction === 'ltr' || direction === 'btt' ? 1 : -1
        break

      // Up is plus
      case KeyCode.UP:
        offset = direction !== 'ttb' ? 1 : -1
        break

      // Down is minus
      case KeyCode.DOWN:
        offset = direction !== 'ttb' ? -1 : 1
        break

      case KeyCode.HOME:
        offset = 'min'
        break

      case KeyCode.END:
        offset = 'max'
        break

      case KeyCode.PAGE_UP:
        offset = 2
        break

      case KeyCode.PAGE_DOWN:
        offset = -2
        break

      case KeyCode.BACKSPACE:
      case KeyCode.DELETE:
        emit('delete', props.valueIndex!)
        break
    }

    if (offset !== null) {
      e.preventDefault()
      emit('offsetChange', offset, props.valueIndex!)
    }
  }
}

function handleKeyUp(e: KeyboardEvent) {
  switch (e.which || e.keyCode) {
    case KeyCode.LEFT:
    case KeyCode.RIGHT:
    case KeyCode.UP:
    case KeyCode.DOWN:
    case KeyCode.HOME:
    case KeyCode.END:
    case KeyCode.PAGE_UP:
    case KeyCode.PAGE_DOWN:
      emit('changeComplete')
      break
  }
}

defineExpose({
  focus: () => {
    handleNodeRef.value?.focus()
  },
})

// ============================ Render ============================
const handleClass = computed(() => {
  const { prefixCls, valueIndex, dragging, draggingDelete } = props
  const { range, classNames } = sliderContext.value
  const handlePrefixCls = `${prefixCls}-handle`
  return cls(
    handlePrefixCls,
    valueIndex !== null && range && `${handlePrefixCls}-${valueIndex + 1}`,
    dragging && `${handlePrefixCls}-dragging`,
    draggingDelete && `${handlePrefixCls}-dragging-delete`,
    mergedDisabled.value && `${handlePrefixCls}-disabled`,
    classNames?.handle,
  )
})

const handleStyle = computed(() => {
  const { direction, min, max, styles } = sliderContext.value
  return {
    ...getDirectionStyle(direction, props.value, min, max),
    ...attrs.style as CSSProperties,
    ...styles?.handle,
  }
})

const divProps = computed(() => {
  const { value, valueIndex } = props
  if (valueIndex === null) {
    return
  }
  const {
    min,
    max,
    direction,
    tabIndex,
    ariaLabelForHandle,
    ariaLabelledByForHandle,
    ariaDescribedByForHandle,
    ariaRequired,
    ariaInvalid,
    ariaValueTextFormatterForHandle,
  } = sliderContext.value
  return {
    'tabindex': mergedDisabled.value ? null : getIndex(tabIndex, valueIndex),
    'role': 'slider',
    'aria-valuemin': min,
    'aria-valuemax': max,
    'aria-valuenow': value,
    'aria-disabled': mergedDisabled.value,
    'aria-label': getIndex(ariaLabelForHandle, valueIndex),
    'aria-labelledby': getIndex(ariaLabelledByForHandle, valueIndex),
    'aria-describedby': getIndex(ariaDescribedByForHandle, valueIndex),
    'aria-required': getIndex(ariaRequired, valueIndex),
    'aria-invalid': getIndex(ariaInvalid, valueIndex),
    'aria-valuetext': getIndex(ariaValueTextFormatterForHandle, valueIndex)?.(value),
    'aria-orientation': direction === 'ltr' || direction === 'rtl' ? 'horizontal' : 'vertical',
    'onMousedown': onInternalStartMove,
    'onTouchstart': onInternalStartMove,
    'onFocus': onInternalFocus,
    'onMouseenter': onInternalMouseEnter,
    'onKeydown': onKeyDown,
    'onKeyup': handleKeyUp,
  }
})

const nodeProps = computed(() => ({
  class: handleClass.value,
  style: handleStyle.value,
  ...divProps.value,
  // Ends up as an attribute that is in the snapshots of users
  mock: props.mock,
}))

const [getContent, getContentAttrs] = useHandleContent({ props, attrs, nodeProps, nodeRef: handleNodeRef })
</script>

<template>
  <component :is="getContent()" v-bind="getContentAttrs()" />
</template>
