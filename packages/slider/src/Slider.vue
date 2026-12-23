<script setup lang="ts">
import type { Ref } from 'vue'
import type { SliderContextProps } from './context'
import type { Direction, HandlesRef, InternalMarkObj, OnStartMove, SliderProps, ValueType } from './interface'
import { isVueRenderable } from '@v-c/util'
import isEqual from '@v-c/util/dist/isEqual'
import warning from '@v-c/util/dist/warning'
import { computed, isVNode, ref, shallowRef, watch } from 'vue'
import { useProviderSliderContext } from './context'
import Handles from './Handles/index.vue'
import useDisabled from './hooks/useDisabled'
import useDrag from './hooks/useDrag'
import useOffset, { getClosestEnabledHandleIndex } from './hooks/useOffset'
import useRange from './hooks/useRange'
import Marks from './Marks/index.vue'
import Steps from './Steps/index.vue'
import Tracks from './Tracks/index.vue'

// The compiler finds no runtime type for the type parameter of `SliderProps`
type InternalSliderProps = Omit<SliderProps, 'value' | 'defaultValue'> & {
  value?: number | number[] | null
  defaultValue?: number | number[] | null
}

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<InternalSliderProps>(), {
  prefixCls: 'vc-slider',
  keyboard: true,
  disabled: false,
  min: 0,
  max: 100,
  step: 1,
  allowCross: true,
  pushable: false,
  included: true,
  tabIndex: 0,
  track: true,
  autoFocus: undefined,
  range: undefined,
  reverse: undefined,
  vertical: undefined,
  dots: undefined,
  ariaRequired: undefined,
  ariaInvalid: undefined,
})

const emit = defineEmits<{
  beforeChange: [value: any]
  change: [value: any]
  afterChange: [value: any]
  changeComplete: [value: any]
}>()

defineSlots<{
  mark?: (props: { point: number, label?: any }) => any
}>()

const mergedPrefixCls = computed(() => props.prefixCls ?? 'vc-slider')
// rc-slider#1069: `disabled` is now `boolean | boolean[]`. `useDisabled`
// gives us a stable per-handle lookup plus a `getDisabledState` derived
// from the current value list (set further below).
const rawDisabled = computed(() => props.disabled ?? false)
const { isHandleDisabled, getDisabledState } = useDisabled(rawDisabled)
const mergedAllowCross = computed(() => props.allowCross ?? true)

const direction = computed<Direction>(() => {
  if (props.vertical) {
    return props.reverse ? 'ttb' : 'btt'
  }
  return props.reverse ? 'rtl' : 'ltr'
})

// ============================ Range =============================
const rangeConfig = computed(() => {
  const [
    rangeEnabled,
    rangeEditable,
    rangeDraggableTrack,
    minCount,
    maxCount,
  ] = useRange(props.range)
  return {
    rangeEnabled,
    rangeEditable,
    rangeDraggableTrack,
    minCount,
    maxCount,
  }
})
const rangeEnabled = computed(() => rangeConfig.value.rangeEnabled)
const minCount = computed(() => rangeConfig.value.minCount ?? 0)

const mergedMin = computed(() => (Number.isFinite(props.min ?? 0) ? props.min ?? 0 : 0))
const mergedMax = computed(() => (Number.isFinite(props.max ?? 100) ? props.max ?? 100 : 100))

// ============================= Step =============================
const mergedStep = computed<number | null>(() => {
  // `null` is a valid value: only the marks can be selected
  const step = props.step === undefined ? 1 : props.step
  if (step !== null && step <= 0) {
    return 1
  }
  return step
})

// ============================= Push =============================
const mergedPush = computed<false | number | null>(() => {
  const pushable = props.pushable ?? false
  if (typeof pushable === 'boolean') {
    return pushable ? mergedStep.value : false
  }
  return pushable >= 0 ? pushable : false
})

// ============================ Marks =============================
const markList = computed<InternalMarkObj[]>(() => {
  return Object.keys(props.marks || {})
    .map<InternalMarkObj>((key) => {
      const mark = props.marks?.[key]
      const markObj: InternalMarkObj = {
        value: Number(key),
      }

      if (
        mark
        && typeof mark === 'object'
        && !isVNode(mark)
        // A DOM node has a `style` too
        && !('nodeType' in mark)
        && ('label' in mark || 'style' in mark)
      ) {
        markObj.style = mark.style
        markObj.label = mark.label
      }
      else {
        markObj.label = mark
      }

      return markObj
    })
    .filter(({ label }) => isVueRenderable(label))
    .sort((a, b) => a.value - b.value)
})

// ============================ Format ============================
const [formatValue, offsetValues] = useOffset(
  mergedMin,
  mergedMax,
  mergedStep,
  markList,
  mergedAllowCross,
  mergedPush,
  isHandleDisabled,
)
const formatValueRef = shallowRef(formatValue)
const offsetValuesRef = shallowRef(offsetValues)

// ============================ Values ============================
const mergedValue = shallowRef<ValueType | null | undefined>(
  props.value !== undefined ? props.value : props.defaultValue,
)

watch(
  () => props.value,
  (val) => {
    if (val !== undefined) {
      mergedValue.value = val
    }
  },
)

const rawValues = computed<number[]>(() => {
  const valueList
    = mergedValue.value === null || mergedValue.value === undefined
      ? []
      : Array.isArray(mergedValue.value)
        ? mergedValue.value
        : [mergedValue.value]

  const [val0 = mergedMin.value] = valueList
  let returnValues: number[] = mergedValue.value === null ? [] : [val0]

  // Format as range
  if (rangeEnabled.value) {
    returnValues = [...valueList]

    // When count provided or value is `undefined`, we fill values
    if (typeof props.count === 'number' || mergedValue.value === undefined) {
      const pointCount
        = typeof props.count === 'number' && props.count >= 0 ? props.count + 1 : 2
      returnValues = returnValues.slice(0, pointCount)

      // Fill with count
      while (returnValues.length < pointCount) {
        returnValues.push(returnValues[returnValues.length - 1] ?? mergedMin.value)
      }
    }
    returnValues.sort((a, b) => a - b)
  }

  // Align in range
  returnValues.forEach((val, index) => {
    returnValues[index] = formatValue(val)
  })

  return returnValues
})

// =========================== onChange ===========================
const handlesRef = ref<HandlesRef>()
const containerRef = ref<HTMLDivElement>()

function getTriggerValue(triggerValues: number[]): ValueType {
  return rangeEnabled.value ? triggerValues : triggerValues[0]
}

// The last array created here. The others belong to the user, who may still mutate them.
let ownValues: number[] | undefined

function triggerChange(nextValues: number[]) {
  const cloneNextValues = [...nextValues].sort((a, b) => a - b)

  if (!isEqual(cloneNextValues, rawValues.value, true)) {
    const triggerValue = getTriggerValue(cloneNextValues)
    emit('change', triggerValue)
  }
  // Dragging inside one step: a new array would only update every child for nothing.
  // An array from the props is always replaced.
  else if (
    Array.isArray(mergedValue.value)
      ? mergedValue.value === ownValues
      && mergedValue.value !== props.value
      && isEqual(cloneNextValues, mergedValue.value, true)
      : cloneNextValues.length === 1 && cloneNextValues[0] === mergedValue.value
  ) {
    return
  }

  ownValues = cloneNextValues
  mergedValue.value = cloneNextValues as ValueType
}

function finishChange(draggingDelete?: boolean) {
  if (draggingDelete) {
    handlesRef.value?.hideHelp()
  }

  const finishValue = getTriggerValue(rawValues.value)
  emit('afterChange', finishValue)
  warning(
    !props.onAfterChange,
    '[vc-slider] `onAfterChange` is deprecated. Please use `onChangeComplete` instead.',
  )
  emit('changeComplete', finishValue)
}

// rc-slider#1069: derive whole-slider `disabled` and `hasDisabledHandle` from
// the per-handle map. When any handle is disabled, range edit / delete are
// suppressed because we can't keep boundary semantics straight under those
// operations.
const disabledState = computed(() => getDisabledState(rawValues.value))
const mergedDisabled = computed(() => disabledState.value[0])
const hasDisabledHandle = computed(() => disabledState.value[1])
const effectiveRangeEditable = computed(
  () => rangeConfig.value.rangeEditable && !hasDisabledHandle.value,
)

function onDelete(index: number) {
  if (mergedDisabled.value || !effectiveRangeEditable.value || rawValues.value.length <= minCount.value) {
    return
  }

  const cloneNextValues = [...rawValues.value]
  cloneNextValues.splice(index, 1)

  const triggerValue = getTriggerValue(cloneNextValues)
  emit('beforeChange', triggerValue)
  triggerChange(cloneNextValues)

  const nextFocusIndex = Math.max(0, index - 1)
  handlesRef.value?.hideHelp()
  handlesRef.value?.focus(nextFocusIndex)
}

const [
  draggingIndex,
  draggingValue,
  draggingDelete,
  cacheValues,
  onStartDrag,
] = useDrag(
  containerRef as unknown as Ref<HTMLDivElement>,
  direction,
  rawValues,
  mergedMin,
  mergedMax,
  formatValueRef,
  triggerChange,
  finishChange,
  offsetValuesRef,
  effectiveRangeEditable,
  minCount,
  isHandleDisabled,
)

/**
 * When `rangeEditable` will insert a new value in the values array.
 * Else it will replace the value in the values array.
 */
function changeToCloseValue(newValue: number, e?: MouseEvent) {
  if (!mergedDisabled.value) {
    // rc-slider#1069: when the click target falls into a segment fenced off
    // by disabled handles (with no enabled handle reachable), bail instead
    // of forcing an enabled handle to a boundary value.
    const valueIndex = rawValues.value.length
      ? getClosestEnabledHandleIndex(
          rawValues.value,
          newValue,
          mergedMin.value,
          mergedMax.value,
          mergedPush.value,
          isHandleDisabled,
        )
      : 0

    if (valueIndex === -1) {
      return
    }

    const cloneNextValues = [...rawValues.value]

    let valueBeforeIndex = 0
    const valueDist = rawValues.value.length
      ? Math.abs(newValue - rawValues.value[valueIndex])
      : mergedMax.value - mergedMin.value

    rawValues.value.forEach((val, index) => {
      if (val < newValue) {
        valueBeforeIndex = index
      }
    })

    let focusIndex = valueIndex
    let valueOffset = 0

    if (!rawValues.value.length) {
      cloneNextValues.push(newValue)
      focusIndex = 0
    }
    else if (
      effectiveRangeEditable.value
      && valueDist !== 0
      && (!rangeConfig.value.maxCount || rawValues.value.length < rangeConfig.value.maxCount)
    ) {
      cloneNextValues.splice(valueBeforeIndex + 1, 0, newValue)
      focusIndex = valueBeforeIndex + 1
    }
    else {
      valueOffset = newValue - rawValues.value[valueIndex]
      focusIndex = valueIndex
    }

    if (rawValues.value.length) {
      const { values: nextValues } = offsetValues(
        cloneNextValues,
        valueOffset,
        focusIndex,
        'dist',
      )
      cloneNextValues.splice(0, cloneNextValues.length, ...nextValues)
    }

    if (rangeEnabled.value && !rawValues.value.length && props.count === undefined) {
      cloneNextValues.push(newValue)
    }

    const nextValue = getTriggerValue(cloneNextValues)
    emit('beforeChange', nextValue)
    triggerChange(cloneNextValues)

    if (e) {
      (document.activeElement as HTMLElement)?.blur?.()
      handlesRef.value?.focus(focusIndex)
      onStartDrag(e, focusIndex, cloneNextValues)
    }
    else {
      emit('afterChange', nextValue)
      warning(
        !props.onAfterChange,
        '[vc-slider] `onAfterChange` is deprecated. Please use `onChangeComplete` instead.',
      )
      emit('changeComplete', nextValue)
    }
  }
}

// ============================ Click =============================
function onSliderMouseDown(e: MouseEvent) {
  e.preventDefault()

  const rect = containerRef.value?.getBoundingClientRect()
  if (!rect) {
    return
  }

  const { width, height, left, top, bottom, right } = rect
  const { clientX, clientY } = e

  let percent: number
  switch (direction.value) {
    case 'btt':
      percent = (bottom - clientY) / height
      break

    case 'ttb':
      percent = (clientY - top) / height
      break

    case 'rtl':
      percent = (right - clientX) / width
      break

    default:
      percent = (clientX - left) / width
  }

  const nextValue = mergedMin.value + percent * (mergedMax.value - mergedMin.value)
  changeToCloseValue(formatValue(nextValue), e)
}

// =========================== Keyboard ===========================
// rc-slider#1069: remember the offset target's handle index so the focus
// re-target after re-render finds the right slot even when the value list
// shifts past it. After the render, as `handleRender` may have made a new handle.
const keyboardValue = shallowRef<{ value: number, index: number } | null>(null)

function onHandleOffsetChange(offset: number | 'min' | 'max', valueIndex: number) {
  if (!mergedDisabled.value && !isHandleDisabled(valueIndex)) {
    const next = offsetValues(rawValues.value, offset, valueIndex)

    const currentValue = getTriggerValue(rawValues.value)
    emit('beforeChange', currentValue)
    triggerChange(next.values)

    keyboardValue.value = { value: next.value, index: valueIndex }
  }
}

watch(keyboardValue, (val) => {
  if (val !== null) {
    const valueIndex = rawValues.value[val.index] === val.value
      ? val.index
      : rawValues.value.indexOf(val.value)
    if (valueIndex >= 0) {
      handlesRef.value?.focus(valueIndex)
    }
  }

  keyboardValue.value = null
}, { flush: 'post' })

// ============================= Drag =============================
const mergedDraggableTrack = computed(() => {
  const { rangeDraggableTrack } = rangeConfig.value
  if (rangeDraggableTrack && mergedStep.value === null) {
    if (process.env.NODE_ENV !== 'production') {
      warning(false, '`draggableTrack` is not supported when `step` is `null`.')
    }
    return false
  }
  return rangeDraggableTrack
})

const onStartMove: OnStartMove = (e, valueIndex) => {
  onStartDrag(e, valueIndex)
  const triggerValue = getTriggerValue(rawValues.value)
  emit('beforeChange', triggerValue)
}

// Auto focus for updated handle
const dragging = computed(() => draggingIndex.value !== -1)
watch(dragging, (isDragging) => {
  if (!isDragging && draggingValue.value !== null && draggingValue.value !== undefined) {
    const valueIndex = rawValues.value.lastIndexOf(draggingValue.value)
    if (valueIndex >= 0) {
      handlesRef.value?.focus(valueIndex)
    }
  }
}, { flush: 'post' })

// =========================== Included ===========================
const sortedCacheValues = computed(() => [...cacheValues.value].sort((a, b) => a - b))
const includedRange = computed<[number, number]>(() => {
  if (!rangeEnabled.value) {
    return [mergedMin.value, sortedCacheValues.value[0] ?? mergedMin.value]
  }
  if (!sortedCacheValues.value.length) {
    return [mergedMin.value, mergedMin.value]
  }
  return [
    sortedCacheValues.value[0],
    sortedCacheValues.value[sortedCacheValues.value.length - 1],
  ]
})
const includedStart = computed(() => includedRange.value[0])
const includedEnd = computed(() => includedRange.value[1])

// ============================= Refs =============================
defineExpose({
  focus: () => {
    handlesRef.value?.focus(0)
  },
  blur: () => {
    const { activeElement } = document
    if (containerRef.value?.contains(activeElement)) {
      (activeElement as HTMLElement)?.blur()
    }
  },
})

// ========================== Auto Focus ==========================
watch(
  () => props.autoFocus,
  (autoFocus) => {
    if (autoFocus) {
      handlesRef.value?.focus(0)
    }
  },
  { immediate: true },
)

// =========================== Context ============================
// Getters, so that a component only depends on what it reads.
useProviderSliderContext(shallowRef<SliderContextProps>({
  get min() { return mergedMin.value },
  get max() { return mergedMax.value },
  get direction() { return direction.value },
  get disabled() { return mergedDisabled.value },
  get keyboard() { return props.keyboard ?? true },
  get step() { return mergedStep.value },
  get included() { return props.included ?? true },
  get includedStart() { return includedStart.value },
  get includedEnd() { return includedEnd.value },
  get range() { return rangeEnabled.value },
  get tabIndex() { return props.tabIndex ?? 0 },
  get ariaLabelForHandle() { return props.ariaLabelForHandle },
  get ariaLabelledByForHandle() { return props.ariaLabelledByForHandle },
  get ariaDescribedByForHandle() { return props.ariaDescribedByForHandle },
  get ariaRequired() { return props.ariaRequired },
  get ariaInvalid() { return props.ariaInvalid },
  get ariaValueTextFormatterForHandle() { return props.ariaValueTextFormatterForHandle },
  get styles() { return props.styles || {} },
  get classNames() { return props.classNames || {} },
  isHandleDisabled,
}))

// ============================ Render ============================
const onInternalFocus = (e: FocusEvent) => props.onFocus?.(e)
const onInternalBlur = (e: FocusEvent) => props.onBlur?.(e)
</script>

<template>
  <div
    ref="containerRef"
    :class="[
      mergedPrefixCls,
      className,
      $attrs.class,
      mergedDisabled && `${mergedPrefixCls}-disabled`,
      vertical ? `${mergedPrefixCls}-vertical` : `${mergedPrefixCls}-horizontal`,
      markList.length && `${mergedPrefixCls}-with-marks`,
    ]"
    :style="props.style"
    @mousedown="onSliderMouseDown"
    :id="id"
    v-bind="$attrs"
  >
    <div :class="[`${mergedPrefixCls}-rail`, classNames?.rail]" :style="[railStyle, styles?.rail]" />

    <Tracks
      v-if="track !== false"
      :prefix-cls="mergedPrefixCls"
      :track-style="trackStyle"
      :values="rawValues"
      :start-point="startPoint"
      :on-start-move="mergedDraggableTrack ? onStartMove : undefined"
    />

    <Steps
      :prefix-cls="mergedPrefixCls"
      :marks="markList"
      :dots="dots"
      :active-style="activeDotStyle"
    />

    <Handles
      ref="handlesRef"
      :prefix-cls="mergedPrefixCls"
      :handle-style="handleStyle"
      :values="cacheValues"
      :dragging-index="draggingIndex"
      :dragging-delete="draggingDelete"
      :handle-render="handleRender"
      :active-handle-render="activeHandleRender"
      @start-move="onStartMove"
      @offset-change="onHandleOffsetChange"
      @focus="onInternalFocus"
      @blur="onInternalBlur"
      @change-complete="finishChange()"
      @delete="onDelete"
    />

    <Marks :prefix-cls="mergedPrefixCls" :marks="markList" @click="value => changeToCloseValue(value)">
      <template v-if="$slots.mark" #mark="slotProps">
        <slot name="mark" v-bind="slotProps" />
      </template>
    </Marks>
  </div>
</template>
