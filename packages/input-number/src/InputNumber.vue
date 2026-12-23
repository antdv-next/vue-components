<script setup lang="ts">
import type { DecimalClass } from '@v-c/mini-decimal'
import type { InputFocusOptions } from '@v-c/util/dist/Dom/focus'
import type { InputNumberProps } from './interface'
import getMiniDecimal, {
  getNumberPrecision,
  num2str,
  toFixed,
  validateNumber,
} from '@v-c/mini-decimal'
import { clsx, isVueRenderable, useAllowClear } from '@v-c/util'
import { triggerFocus } from '@v-c/util/dist/Dom/focus'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { KeyCodeStr } from '@v-c/util/dist/KeyCode'
import { computed, shallowRef, watch, watchEffect } from 'vue'
import useCursor from './hooks/useCursor'
import useFrame from './hooks/useFrame'
import StepHandler from './StepHandler.vue'
import { getDecimalIfValidate, getDecimalValue, getDecupleSteps, getWheelDeltaY } from './utils/numberUtil'

/** The compiler finds no runtime type for what depends on a type parameter or another package. */
interface ValueProps {
  min?: string | number
  max?: string | number
  step?: string | number
  defaultValue?: string | number
  value?: string | number | null
}

defineOptions({ name: 'InputNumber', inheritAttrs: false })

const props = withDefaults(defineProps<Omit<InputNumberProps, 'min' | 'max' | 'step' | 'defaultValue' | 'value'> & ValueProps>(), {
  prefixCls: 'vc-input-number',
  step: 1,
  controls: true,
  changeOnWheel: false,
  mode: 'input',
  stringMode: false,
  disabled: undefined,
  readOnly: undefined,
  allowClear: undefined,
  keyboard: undefined,
  changeOnBlur: undefined,
})

const emit = defineEmits<{ 'update:value': [value: any] }>()

const slots = defineSlots<{
  prefix?: () => any
  suffix?: () => any
  upHandler?: () => any
  downHandler?: () => any
  clearIcon?: () => any
}>()

/** Accumulated wheel distance that adds up to a single step. */
const WHEEL_STEP_DISTANCE = 100
/** Idle gap after which a new wheel gesture starts from scratch. */
const WHEEL_DELTA_RESET_INTERVAL = 200

const renderNode = useRenderNode()

const focus = shallowRef(false)
const clearConfig = useAllowClear(() => props.allowClear)
// Only read by handlers and watchers, so these need no ref
let isUserTyping = false
let isComposing = false
let isShiftDown = false

const rootRef = shallowRef<HTMLDivElement>()
const inputRef = shallowRef<HTMLInputElement>()

defineExpose({
  focus: (option?: InputFocusOptions) => {
    if (inputRef.value) {
      triggerFocus(inputRef.value, option)
    }
  },
  blur: () => {
    inputRef.value?.blur?.()
  },
  nativeElement: computed(() => rootRef.value || inputRef.value || null),
  input: inputRef,
})

// ============================ Value =============================
const decimalValue = shallowRef<DecimalClass>(getMiniDecimal((props.value ?? props.defaultValue ?? '') as any))

function setUncontrolledDecimalValue(newDecimal: DecimalClass) {
  if (props.value === undefined) {
    decimalValue.value = newDecimal
  }
}

// ====================== Parser & Formatter ======================
function getPrecision(numStr: string, userTyping: boolean) {
  if (userTyping) {
    return undefined
  }

  if (props.precision !== undefined && props.precision >= 0) {
    return props.precision
  }

  return Math.max(getNumberPrecision(numStr), getNumberPrecision(props.step ?? 1))
}

function mergedParser(num: string | number) {
  const numStr = String(num)

  if (props.parser) {
    return props.parser(numStr)
  }

  let parsedStr = numStr
  if (props.decimalSeparator) {
    parsedStr = parsedStr.replace(props.decimalSeparator, '.')
  }

  return parsedStr.replace(/[^\w.-]+/g, '')
}

const inputValue = shallowRef<string | number>('')
/** The text that `formatter` gets as `input`. */
let latestInput: string | number = ''
let inputValueUpdateId = 0

function mergedFormatter(number: string, userTyping: boolean) {
  if (props.formatter) {
    return props.formatter(number, { userTyping, input: String(latestInput) })
  }

  let str = typeof number === 'number' ? num2str(number) : number

  if (!userTyping) {
    const mergedPrecision = getPrecision(str, userTyping)

    if (validateNumber(str) && (props.decimalSeparator || (mergedPrecision !== undefined && mergedPrecision >= 0))) {
      const separatorStr = props.decimalSeparator || '.'

      str = toFixed(str, separatorStr, mergedPrecision)
    }
  }

  return str
}

function syncInputValue() {
  const initValue = props.defaultValue ?? props.value
  if (decimalValue.value.isInvalidate() && ['string', 'number'].includes(typeof initValue as any)) {
    inputValue.value = Number.isNaN(initValue as any) ? '' : (initValue as any)
  }
  else {
    inputValue.value = mergedFormatter(decimalValue.value.toString(), false)
  }
  latestInput = inputValue.value
}

syncInputValue()

watch(inputValue, (val) => {
  latestInput = val
})

function setInputValue(newValue: DecimalClass, userTyping: boolean) {
  inputValue.value = mergedFormatter(
    newValue.isInvalidate()
      ? newValue.toString(false)
      : newValue.toString(!userTyping),
    userTyping,
  )
}

// >>> Max & Min limit
const maxDecimal = computed(() => props.max !== undefined ? getDecimalIfValidate(props.max as any) : null)
const minDecimal = computed(() => props.min !== undefined ? getDecimalIfValidate(props.min as any) : null)

const upDisabled = computed(() => {
  if (!maxDecimal.value || !decimalValue.value || decimalValue.value.isInvalidate()) {
    return false
  }

  return maxDecimal.value.lessEquals(decimalValue.value)
})

const downDisabled = computed(() => {
  if (!minDecimal.value || !decimalValue.value || decimalValue.value.isInvalidate()) {
    return false
  }

  return decimalValue.value.lessEquals(minDecimal.value)
})

// Cursor controller
let recordCursor: (() => void) | undefined
let restoreCursor: (() => void) | undefined
watchEffect(() => {
  if (inputRef.value) {
    [recordCursor, restoreCursor] = useCursor(inputRef.value, focus.value)
  }
})

// ============================= Data =============================
function getRangeValue(target: DecimalClass) {
  if (maxDecimal.value && !target.lessEquals(maxDecimal.value)) {
    return maxDecimal.value
  }

  if (minDecimal.value && !minDecimal.value.lessEquals(target)) {
    return minDecimal.value
  }

  return null
}

function isInRange(target: DecimalClass) {
  return !getRangeValue(target)
}

function triggerValueUpdate(newValue: DecimalClass, userTyping: boolean): DecimalClass {
  let updateValue = newValue

  let isRangeValidate = isInRange(updateValue) || updateValue.isEmpty()

  if (!updateValue.isEmpty() && !userTyping) {
    updateValue = getRangeValue(updateValue) || updateValue
    isRangeValidate = true
  }

  if (!props.readOnly && !props.disabled && isRangeValidate) {
    const numStr = updateValue.toString()
    const mergedPrecision = getPrecision(numStr, userTyping)
    if (mergedPrecision !== undefined && mergedPrecision >= 0) {
      updateValue = getMiniDecimal(toFixed(numStr, '.', mergedPrecision))

      if (!isInRange(updateValue)) {
        updateValue = getMiniDecimal(toFixed(numStr, '.', mergedPrecision, true))
      }
    }

    if (!updateValue.equals(decimalValue.value)) {
      setUncontrolledDecimalValue(updateValue)
      const outValue = updateValue.isEmpty() ? null : getDecimalValue(props.stringMode, updateValue)
      emit('update:value', outValue as any)
      props.onChange?.(outValue as any)

      if (props.value === undefined) {
        setInputValue(updateValue, userTyping)
      }
    }

    return updateValue
  }

  return decimalValue.value
}

// ========================== User Input ==========================
const onNextPromise = useFrame()

function collectInputValue(inputStr: string) {
  inputValueUpdateId += 1
  const currentUpdateId = inputValueUpdateId

  recordCursor?.()

  latestInput = inputStr
  inputValue.value = inputStr

  if (!isComposing) {
    const finalValue = mergedParser(inputStr)
    const finalDecimal = getMiniDecimal(finalValue as any)
    if (!finalDecimal.isNaN()) {
      triggerValueUpdate(finalDecimal, true)
    }
  }

  props.onInput?.(inputStr)

  onNextPromise(() => {
    if (currentUpdateId !== inputValueUpdateId) {
      return
    }

    let nextInputStr = inputStr
    if (!props.parser) {
      nextInputStr = inputStr.replace(/。/g, '.')
    }

    if (nextInputStr !== inputStr) {
      collectInputValue(nextInputStr)
    }
  })
}

// >>> Composition
function onInternalCompositionStart(e: CompositionEvent) {
  isComposing = true
  props.onCompositionStart?.(e)
}

function onInternalCompositionEnd(e: CompositionEvent) {
  isComposing = false
  props.onCompositionEnd?.(e)

  if (inputRef.value) {
    collectInputValue(inputRef.value.value)
  }
}

// >>> Input
function onInternalInput(e: Event) {
  collectInputValue((e.target as HTMLInputElement).value)
}

// ============================= Step =============================
function onInternalStep(up: boolean, emitter: 'handler' | 'keyboard' | 'wheel') {
  // Ignore step since out of range, or the value can not be changed by user
  if (props.readOnly || props.disabled || (up && upDisabled.value) || (!up && downDisabled.value)) {
    return
  }

  isUserTyping = false

  // Read the step once: a synchronous blur from onChange can reset the Shift state.
  const offset = isShiftDown ? getDecupleSteps(props.step ?? 1) : props.step ?? 1
  let stepDecimal = getMiniDecimal(offset)
  if (!up) {
    stepDecimal = stepDecimal.negate()
  }

  const target = (decimalValue.value || getMiniDecimal(0)).add(stepDecimal.toString())

  const updatedValue = triggerValueUpdate(target, false)

  const outValue = getDecimalValue(props.stringMode, updatedValue)
  props.onStep?.(outValue as any, {
    offset,
    type: up ? 'up' : 'down',
    emitter,
  })

  inputRef.value?.focus()
}

// ============================ Flush =============================
function flushInputValue(userTyping: boolean) {
  const parsedValue = getMiniDecimal(mergedParser(inputValue.value))
  let formatValue: DecimalClass

  if (!parsedValue.isNaN()) {
    formatValue = triggerValueUpdate(parsedValue, userTyping)
  }
  else {
    formatValue = triggerValueUpdate(decimalValue.value, userTyping)
  }

  if (props.value !== undefined) {
    setInputValue(decimalValue.value, false)
  }
  else if (!formatValue.isNaN()) {
    setInputValue(formatValue, false)
  }
}

function onInternalBeforeInput(e: InputEvent) {
  isUserTyping = true
  props.onBeforeInput?.(e)
}

function onInternalKeyDown(event: KeyboardEvent) {
  const { key } = event
  isUserTyping = true

  isShiftDown = event.shiftKey

  if (key === KeyCodeStr.Enter) {
    if (!isComposing) {
      isUserTyping = false
    }
    flushInputValue(false)
    props.onPressEnter?.(event)
  }

  if (props.keyboard === false) {
    props.onKeyDown?.(event)
    return
  }

  if (!isComposing && ['Up', 'ArrowUp', 'Down', 'ArrowDown'].includes(key)) {
    onInternalStep(key === 'Up' || key === 'ArrowUp', 'keyboard')
    event.preventDefault()
  }

  props.onKeyDown?.(event)
}

function onInternalKeyUp(event: KeyboardEvent) {
  isUserTyping = false
  isShiftDown = false
  props.onKeyUp?.(event)
}

// ============================ Wheel ============================
// Accumulate wheel distance instead of stepping per event: high-resolution
// trackpads emit many tiny deltas, which would otherwise race the value.
let wheelDelta = 0
let wheelTimestamp = 0

function resetWheel() {
  wheelDelta = 0
  wheelTimestamp = 0
}

function onInternalWheel(event: WheelEvent) {
  const delta = getWheelDeltaY(event)
  if (!delta) {
    return
  }

  const eventTimestamp = event.timeStamp || Date.now()
  if (eventTimestamp - wheelTimestamp > WHEEL_DELTA_RESET_INTERVAL) {
    wheelDelta = 0
  }
  wheelTimestamp = eventTimestamp

  // Reversing direction mid-gesture should not be damped by leftover travel.
  if (wheelDelta && Math.sign(wheelDelta) !== Math.sign(delta)) {
    wheelDelta = 0
  }

  wheelDelta += delta

  if (Math.abs(wheelDelta) >= WHEEL_STEP_DISTANCE) {
    // moving mouse wheel rises wheel event with deltaY < 0
    // scroll value grows from top to bottom, as screen Y coordinate
    onInternalStep(wheelDelta < 0, 'wheel')
    wheelDelta -= Math.sign(wheelDelta) * WHEEL_STEP_DISTANCE
  }
}

watchEffect((onCleanup) => {
  const input = inputRef.value
  if (props.changeOnWheel && focus.value && input) {
    const onWheel = (event: WheelEvent) => {
      onInternalWheel(event)
      event.preventDefault()
    }
    input.addEventListener('wheel', onWheel, { passive: false })
    // Remove from the element the listener was added to, without reading
    // reactive state (the cleanup may run inside the parent's render effect).
    onCleanup(() => {
      input.removeEventListener('wheel', onWheel)
      resetWheel()
    })
  }
})

// >>> Focus & Blur
function onInternalBlur(e: FocusEvent) {
  // Moving focus between internal controls does not blur InputNumber.
  if (e.relatedTarget instanceof Node && rootRef.value?.contains(e.relatedTarget)) {
    return
  }

  if (props.changeOnBlur ?? true) {
    flushInputValue(false)
  }

  focus.value = false
  isUserTyping = false
  // Shift+Tab can move focus away before this input receives the keyup.
  isShiftDown = false
  resetWheel()
  props.onBlur?.(e)
}

function onInternalFocus(e: FocusEvent) {
  focus.value = true
  props.onFocus?.(e)
}

// >>> Mouse events
function onInternalMouseDown(event: MouseEvent) {
  if (inputRef.value && event.target !== inputRef.value) {
    inputRef.value.focus()
    event.preventDefault()
  }

  props.onMouseDown?.(event)
}

// ============================ Clear =============================
function onClearKeyDown(event: KeyboardEvent) {
  const isStepKey = ['Up', 'ArrowUp', 'Down', 'ArrowDown'].includes(event.key)
  if (event.key === KeyCodeStr.Enter || (props.keyboard !== false && isStepKey)) {
    event.stopPropagation()
  }
}

function onClearClick() {
  isUserTyping = false
  latestInput = ''
  inputValueUpdateId += 1

  const emptyValue = getMiniDecimal(null as any)

  // `triggerValueUpdate` only refreshes the display when the decimal value changes.
  // Clear raw input such as `-`, or restore the source value in controlled mode.
  if (props.value !== undefined) {
    setInputValue(decimalValue.value, false)
  }
  else if (decimalValue.value.isEmpty()) {
    setInputValue(emptyValue, false)
  }

  inputRef.value?.focus()
  triggerValueUpdate(emptyValue, false)
  props.onClear?.()
}

// ========================== Controlled ==========================
watch([() => props.precision, () => props.formatter, () => props.decimalSeparator], () => {
  if (!decimalValue.value.isInvalidate()) {
    setInputValue(decimalValue.value, false)
  }
})

watch(() => props.value, (newVal) => {
  const newValue = getMiniDecimal((newVal ?? '') as any)
  decimalValue.value = newValue
  const currentParsedValue = getMiniDecimal(mergedParser(inputValue.value))

  if (!newValue.equals(currentParsedValue) || !isUserTyping || props.formatter) {
    setInputValue(newValue, isUserTyping)
  }
})

// ============================ Cursor ============================
watch(
  () => inputValue.value,
  () => {
    if (props.formatter) {
      restoreCursor?.()
    }
  },
  {
    flush: 'post',
  },
)

// ============================ Render ============================
/** A slot counts without a look at what it renders, and wins over the prop. */
function hasContent(slot: unknown, node: unknown) {
  return !!slot || isVueRenderable(node)
}

/** `StepHandler` has a default for what renders as nothing, `true` included. */
function hasHandler(slot: unknown, node: unknown) {
  return !!slot || (isVueRenderable(node) && node !== true)
}

const mergedPrefixCls = computed(() => props.prefixCls || 'vc-input-number')
const showClear = computed(() => !props.disabled && !props.readOnly && !clearConfig.value.disabled && String(inputValue.value).length > 0)

function getRootClass() {
  const prefixCls = mergedPrefixCls.value
  const decimal = decimalValue.value
  return clsx(
    prefixCls,
    `${prefixCls}-mode-${props.mode}`,
    props.className,
    props.classNames?.root,
    {
      [`${prefixCls}-focused`]: focus.value,
      [`${prefixCls}-disabled`]: props.disabled,
      [`${prefixCls}-readonly`]: props.readOnly,
      [`${prefixCls}-not-a-number`]: decimal.isNaN(),
      [`${prefixCls}-out-of-range`]: !decimal.isInvalidate() && !isInRange(decimal),
    },
  )
}

function getClearIconClass() {
  const clearIconCls = `${mergedPrefixCls.value}-clear-icon`
  return clsx(
    clearIconCls,
    {
      [`${clearIconCls}-hidden`]: !showClear.value,
      [`${clearIconCls}-has-suffix`]: hasContent(slots.suffix, props.suffix),
    },
    props.classNames?.clear,
  )
}
</script>

<template>
  <div
    ref="rootRef"
    :class="getRootClass()"
    :style="[styles?.root, style]"
    @mousedown="onInternalMouseDown"
    @mouseup="onMouseUp?.($event)"
    @mouseleave="onMouseLeave?.($event)"
    @mousemove="onMouseMove?.($event)"
    @mouseenter="onMouseEnter?.($event)"
    @mouseout="onMouseOut?.($event)"
    @click="onClick?.($event)"
  >
    <StepHandler
      v-if="mode === 'spinner' && controls"
      :prefix-cls="mergedPrefixCls"
      action="down"
      :disabled="downDisabled"
      :class-name="classNames?.action"
      :style="styles?.action"
      :on-step="onInternalStep"
    >
      <template v-if="hasHandler($slots.downHandler, downHandler)" #default>
        <slot v-if="$slots.downHandler" name="downHandler" />
        <component :is="renderNode(downHandler)" v-else />
      </template>
    </StepHandler>

    <div v-if="hasContent($slots.prefix, prefix)" :class="[`${mergedPrefixCls}-prefix`, classNames?.prefix]" :style="styles?.prefix">
      <slot v-if="$slots.prefix" name="prefix" />
      <component :is="renderNode(prefix)" v-else />
    </div>

    <input
      ref="inputRef"
      autocomplete="off"
      role="spinbutton"
      :aria-valuemin="min as any"
      :aria-valuemax="max as any"
      :aria-valuenow="decimalValue.isInvalidate() ? null : decimalValue.toString() as any"
      :step="step"
      :class="[`${mergedPrefixCls}-input`, classNames?.input]"
      :style="styles?.input"
      :disabled="disabled"
      :readonly="readOnly"
      :placeholder="placeholder"
      @input="onInternalInput"
      @focus="onInternalFocus"
      @blur="onInternalBlur"
      @keydown="onInternalKeyDown"
      @keyup="onInternalKeyUp"
      @compositionstart="onInternalCompositionStart"
      @compositionend="onInternalCompositionEnd"
      @beforeinput="onInternalBeforeInput"
      v-bind="$attrs"
      :value="inputValue"
    >

    <div v-if="!clearConfig.disabled || hasContent($slots.suffix, suffix)" :class="[`${mergedPrefixCls}-suffix`, classNames?.suffix]" :style="styles?.suffix">
      <button
        v-if="!clearConfig.disabled"
        type="button"
        :aria-label="clearConfig.label ?? 'Clear'"
        :tabindex="clearConfig.tabIndex"
        :disabled="!showClear"
        :class="getClearIconClass()"
        :style="styles?.clear"
        @mousedown.prevent
        @keydown="onClearKeyDown"
        @click="onClearClick"
      >
        <slot v-if="$slots.clearIcon" name="clearIcon" />
        <component :is="renderNode(clearConfig.clearIcon ?? '✖')" v-else />
      </button>
      <slot v-if="$slots.suffix" name="suffix" />
      <component :is="renderNode(suffix)" v-else />
    </div>

    <StepHandler
      v-if="mode === 'spinner' && controls"
      :prefix-cls="mergedPrefixCls"
      action="up"
      :disabled="upDisabled"
      :class-name="classNames?.action"
      :style="styles?.action"
      :on-step="onInternalStep"
    >
      <template v-if="hasHandler($slots.upHandler, upHandler)" #default>
        <slot v-if="$slots.upHandler" name="upHandler" />
        <component :is="renderNode(upHandler)" v-else />
      </template>
    </StepHandler>

    <div v-if="mode === 'input' && controls" :class="[`${mergedPrefixCls}-actions`, classNames?.actions]" :style="styles?.actions">
      <StepHandler
        :prefix-cls="mergedPrefixCls"
        action="up"
        :disabled="upDisabled"
        :class-name="classNames?.action"
        :style="styles?.action"
        :on-step="onInternalStep"
      >
        <template v-if="hasHandler($slots.upHandler, upHandler)" #default>
          <slot v-if="$slots.upHandler" name="upHandler" />
          <component :is="renderNode(upHandler)" v-else />
        </template>
      </StepHandler>
      <StepHandler
        :prefix-cls="mergedPrefixCls"
        action="down"
        :disabled="downDisabled"
        :class-name="classNames?.action"
        :style="styles?.action"
        :on-step="onInternalStep"
      >
        <template v-if="hasHandler($slots.downHandler, downHandler)" #default>
          <slot v-if="$slots.downHandler" name="downHandler" />
          <component :is="renderNode(downHandler)" v-else />
        </template>
      </StepHandler>
    </div>
  </div>
</template>
