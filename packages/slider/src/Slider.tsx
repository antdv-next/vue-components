import type { CSSProperties, Ref } from 'vue'
import type { HandlesRef } from './Handles'
import type {
  AriaValueFormat,
  Direction,
  OnStartMove,
  SliderClassNames,
  SliderStyles,
} from './interface'
import type { InternalMarkObj, MarkObj } from './Marks'
import { classNames as cls, isVueRenderable } from '@v-c/util'
import isEqual from '@v-c/util/dist/isEqual'
import warning from '@v-c/util/dist/warning'
import { computed, defineComponent, isVNode, ref, shallowRef, toRaw, watch } from 'vue'
import { useProviderSliderContext } from './context'
import Handles from './Handles'
import useDisabled from './hooks/useDisabled'
import useDrag from './hooks/useDrag'
import useOffset, { getClosestEnabledHandleIndex } from './hooks/useOffset'
import useRange from './hooks/useRange'
import Marks from './Marks'
import Steps from './Steps'
import Tracks from './Tracks'

export interface RangeConfig {
  editable?: boolean
  draggableTrack?: boolean
  /** Set min count when `editable` */
  minCount?: number
  /** Set max count when `editable` */
  maxCount?: number
}

export interface RenderProps {
  index: number | null
  prefixCls: string
  value: number
  dragging: boolean
  draggingDelete: boolean
  node: any
}

type ValueType = number | number[]

export interface SliderProps<Value extends ValueType = ValueType> {
  prefixCls?: string
  className?: string
  style?: CSSProperties

  classNames?: SliderClassNames
  styles?: SliderStyles

  id?: string

  // Status
  /**
   * `boolean` disables the whole slider (legacy). `boolean[]` disables a
   * specific handle by index (rc-slider#1069); missing entries are treated
   * as `false`. Disabled handles act as fixed anchors enabled handles
   * cannot cross or push past.
   */
  disabled?: boolean | boolean[]
  keyboard?: boolean
  autoFocus?: boolean
  onFocus?: (e: FocusEvent) => void
  onBlur?: (e: FocusEvent) => void

  // Value
  range?: boolean | RangeConfig
  /** @deprecated Use `range.minCount` or `range.maxCount` to handle this */
  count?: number
  min?: number
  max?: number
  step?: number | null
  value?: Value | null
  defaultValue?: Value | null
  onChange?: (value: Value) => void
  /** @deprecated It's always better to use `onChange` instead */
  onBeforeChange?: (value: Value) => void
  /** @deprecated Use `onChangeComplete` instead */
  onAfterChange?: (value: Value) => void
  onChangeComplete?: (value: Value) => void

  // Cross
  allowCross?: boolean
  pushable?: boolean | number

  // Direction
  reverse?: boolean
  vertical?: boolean

  // Style
  included?: boolean
  startPoint?: number
  /** @deprecated Please use `styles.track` instead */
  trackStyle?: CSSProperties | CSSProperties[]
  /** @deprecated Please use `styles.handle` instead */
  handleStyle?: CSSProperties | CSSProperties[]
  /** @deprecated Please use `styles.rail` instead */
  railStyle?: CSSProperties
  dotStyle?: CSSProperties | ((dotValue: number) => CSSProperties)
  activeDotStyle?: CSSProperties | ((dotValue: number) => CSSProperties)

  // Decorations
  marks?: Record<string | number, any | MarkObj>
  dots?: boolean

  // Components
  handleRender?: (props: RenderProps) => any
  activeHandleRender?: (props: RenderProps) => any
  track?: boolean

  // Accessibility
  tabIndex?: number | number[]
  ariaLabelForHandle?: string | string[]
  ariaLabelledByForHandle?: string | string[]
  ariaDescribedByForHandle?: string | string[]
  ariaRequired?: boolean
  ariaInvalid?: boolean
  ariaValueTextFormatterForHandle?: AriaValueFormat | AriaValueFormat[]
}

export interface SliderRef {
  focus: () => void
  blur: () => void
}

const sliderDefaults: SliderProps = {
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
}

const Slider = defineComponent<SliderProps>((props = sliderDefaults, {
  attrs,
  slots,
  emit,
  expose,
}) => {
  const prefixCls = computed(() => props.prefixCls ?? sliderDefaults.prefixCls!)
  // rc-slider#1069: `disabled` is now `boolean | boolean[]`. `useDisabled`
  // gives us a stable per-handle lookup plus a `getDisabledState` derived
  // from the current value list (set further below).
  const rawDisabled = computed(() => props.disabled ?? sliderDefaults.disabled!)
  const { isHandleDisabled, getDisabledState } = useDisabled(rawDisabled)
  const keyboard = computed(() => props.keyboard ?? sliderDefaults.keyboard!)
  const included = computed(() => props.included ?? sliderDefaults.included!)
  const tabIndex = computed(() => props.tabIndex ?? sliderDefaults.tabIndex!)
  const allowCross = computed(() => props.allowCross ?? sliderDefaults.allowCross!)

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
  const rangeEditable = computed(() => rangeConfig.value.rangeEditable)
  const rangeDraggableTrack = computed(() => rangeConfig.value.rangeDraggableTrack)
  const minCount = computed(() => rangeConfig.value.minCount ?? 0)
  const maxCount = computed(() => rangeConfig.value.maxCount)

  const mergedMin = computed(() => (Number.isFinite(props.min ?? 0) ? props.min ?? 0 : 0))
  const mergedMax = computed(() => (Number.isFinite(props.max ?? 100) ? props.max ?? 100 : 100))

  // ============================= Step =============================
  const mergedStep = computed<number | null>(() => {
    // `null` is a valid value: only the marks can be selected
    const step = props.step === undefined ? sliderDefaults.step! : props.step
    if (step !== null && step <= 0) {
      return 1
    }
    return step
  })

  // ============================= Push =============================
  const mergedPush = computed<false | number | null>(() => {
    const pushable = props.pushable ?? sliderDefaults.pushable!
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
    allowCross,
    mergedPush,
    isHandleDisabled,
  )
  const formatValueRef = computed(() => formatValue)
  const offsetValuesRef = computed(() => offsetValues)

  // ============================ Values ============================
  // A bound value always wins, the inner one is only shown without it
  const innerValue = shallowRef<ValueType | null | undefined>(
    props.value !== undefined ? props.value : props.defaultValue,
  )

  watch(
    () => props.value,
    (val, prevVal) => {
      // Without a bound value the last one stays, not a change the parent did not take over
      innerValue.value = val !== undefined ? val : prevVal
    },
  )

  const mergedValue = computed(() => props.value !== undefined ? props.value : innerValue.value)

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

  const getTriggerValue = (triggerValues: number[]): ValueType =>
    (rangeEnabled.value ? triggerValues : triggerValues[0]) as ValueType

  // The last array created here. The others belong to the user, who may still mutate them.
  let ownValues: number[] | undefined

  const triggerChange = (nextValues: number[]) => {
    const cloneNextValues = [...nextValues].sort((a, b) => a - b)

    if (!isEqual(cloneNextValues, rawValues.value, true)) {
      const triggerValue = getTriggerValue(cloneNextValues)
      emit('update:value', triggerValue)
      emit('change', triggerValue)
    }
    // Dragging inside one step: a new array would only update every child for nothing.
    // An array from the props is always replaced.
    else if (
      Array.isArray(innerValue.value)
        ? innerValue.value === ownValues
        && innerValue.value !== props.value
        && isEqual(cloneNextValues, innerValue.value, true)
        : cloneNextValues.length === 1 && cloneNextValues[0] === innerValue.value
    ) {
      return
    }

    ownValues = cloneNextValues
    innerValue.value = cloneNextValues as ValueType
  }

  const triggerChangeComplete = (finishValue: ValueType) => {
    emit('afterChange', finishValue)
    warning(
      !props.onAfterChange,
      '[vc-slider] `onAfterChange` is deprecated. Please use `onChangeComplete` instead.',
    )
    emit('changeComplete', finishValue)
  }

  const finishChange = (draggingDelete?: boolean, interrupted?: boolean) => {
    if (draggingDelete) {
      handlesRef.value?.hideHelp()
    }

    const finishValue = getTriggerValue(rawValues.value)

    // A single slider that is still bound to `null` has no value to report
    if (!interrupted && finishValue !== undefined) {
      triggerChangeComplete(finishValue)
    }
  }

  // rc-slider#1069: derive whole-slider `disabled` and `hasDisabledHandle` from
  // the per-handle map. When any handle is disabled, range edit / delete are
  // suppressed because we can't keep boundary semantics straight under those
  // operations.
  const disabledState = computed(() => getDisabledState(rawValues.value))
  const disabled = computed(() => disabledState.value[0])
  const hasDisabledHandle = computed(() => disabledState.value[1])
  const effectiveRangeEditable = computed(
    () => rangeEditable.value && !hasDisabledHandle.value,
  )

  const onDelete = (index: number) => {
    if (disabled.value || !effectiveRangeEditable.value || rawValues.value.length <= minCount.value) {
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
    triggerChangeComplete(triggerValue)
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
  const changeToCloseValue = (newValue: number, e?: MouseEvent) => {
    if (!disabled.value) {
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
        && (!maxCount.value || rawValues.value.length < maxCount.value)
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
        const { activeElement } = (e.currentTarget as Element).ownerDocument
        ;(activeElement as HTMLElement)?.blur?.()
        handlesRef.value?.focus(focusIndex)
        onStartDrag(e, focusIndex, cloneNextValues)
      }
      else {
        triggerChangeComplete(nextValue)
      }
    }
  }

  // ============================ Click =============================
  const onSliderMouseDown = (e: MouseEvent) => {
    if (e.button !== 0) {
      return
    }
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
  // shifts past it.
  const keyboardValue = shallowRef<{ value: number, index: number } | null>(null)

  const onHandleOffsetChange = (offset: number | 'min' | 'max', valueIndex: number) => {
    if (!disabled.value && !isHandleDisabled(valueIndex)) {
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
  })

  // ============================= Drag =============================
  const mergedDraggableTrack = computed(() => {
    if (rangeDraggableTrack.value && mergedStep.value === null) {
      if (process.env.NODE_ENV !== 'production') {
        warning(false, '`draggableTrack` is not supported when `step` is `null`.')
      }
      return false
    }
    return rangeDraggableTrack.value
  })

  const onStartMove: OnStartMove = (e, valueIndex) => {
    if ('button' in e && e.button !== 0) {
      return
    }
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
  })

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
  expose({
    focus: () => {
      handlesRef.value?.focus(0)
    },
    blur: () => {
      const container = containerRef.value
      const activeElement = container?.ownerDocument.activeElement
      if (activeElement && container?.contains(activeElement)) {
        (activeElement as HTMLElement).blur()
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
  useProviderSliderContext(computed(() => ({
    min: mergedMin.value,
    max: mergedMax.value,
    direction: direction.value,
    disabled: disabled.value,
    keyboard: keyboard.value,
    step: mergedStep.value,
    included: included.value,
    includedStart: includedStart.value,
    includedEnd: includedEnd.value,
    range: rangeEnabled.value,
    tabIndex: tabIndex.value,
    ariaLabelForHandle: props.ariaLabelForHandle,
    ariaLabelledByForHandle: props.ariaLabelledByForHandle,
    ariaDescribedByForHandle: props.ariaDescribedByForHandle,
    ariaRequired: props.ariaRequired,
    ariaInvalid: props.ariaInvalid,
    ariaValueTextFormatterForHandle: props.ariaValueTextFormatterForHandle,
    styles: props.styles || {},
    classNames: props.classNames || {},
    isHandleDisabled,
  })))

  // ============================ Render ============================
  return () => {
    const {
      id,
      startPoint,
      trackStyle,
      handleStyle,
      railStyle,
      dotStyle,
      activeDotStyle,
      dots,
      handleRender,
      activeHandleRender,
      classNames,
      styles,
    } = toRaw(props)

    const mergedClassName = cls(prefixCls.value, props.className, (attrs as any).class, {
      [`${prefixCls.value}-disabled`]: disabled.value,
      [`${prefixCls.value}-vertical`]: props.vertical,
      [`${prefixCls.value}-horizontal`]: !props.vertical,
      [`${prefixCls.value}-with-marks`]: markList.value.length,
    })

    const mergedStyle = {
      ...(props.style as CSSProperties),
      ...(attrs.style as CSSProperties),
    }

    return (
      <div
        ref={containerRef}
        class={mergedClassName}
        style={mergedStyle}
        onMousedown={onSliderMouseDown}
        id={id}
      >
        <div
          class={cls(`${prefixCls.value}-rail`, classNames?.rail)}
          style={{ ...railStyle, ...styles?.rail }}
        />

        {props.track !== false && (
          <Tracks
            prefixCls={prefixCls.value}
            trackStyle={trackStyle}
            values={rawValues.value}
            startPoint={startPoint}
            onStartMove={mergedDraggableTrack.value ? onStartMove : undefined}
          />
        )}

        <Steps
          prefixCls={prefixCls.value}
          marks={markList.value}
          dots={dots}
          style={dotStyle}
          activeStyle={activeDotStyle}
        />

        <Handles
          ref={handlesRef}
          prefixCls={prefixCls.value}
          handleStyle={handleStyle}
          values={cacheValues.value}
          draggingIndex={draggingIndex.value}
          draggingDelete={draggingDelete.value}
          onStartMove={onStartMove}
          onOffsetChange={onHandleOffsetChange}
          onFocus={(e: FocusEvent) => {
            props.onFocus?.(e)
          }}
          onBlur={(e: FocusEvent) => {
            props.onBlur?.(e)
          }}
          handleRender={handleRender}
          activeHandleRender={activeHandleRender}
          onChangeComplete={finishChange}
          onDelete={effectiveRangeEditable.value ? onDelete : () => {}}
        />

        <Marks
          prefixCls={prefixCls.value}
          marks={markList.value}
          onClick={changeToCloseValue}
          v-slots={slots}
        />
      </div>
    )
  }
}, {
  name: 'Slider',
  emits: ['update:value'],
})

export default Slider
