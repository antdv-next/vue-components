<script setup lang="ts">
import type { AxisType } from './Input'
import useMobile from '@v-c/util/dist/hooks/useMobile'
import omit from '@v-c/util/dist/omit'
import { computed, shallowRef, watch } from 'vue'
import { RANGE_INPUT_STYLE, VALUE_KEYS } from './Input'

// ============================= Types =============================
type HandlerSize = 'default' | 'small'

export interface HandlerAxis {
  'value': number
  'min'?: number
  'max'?: number
  'aria-label'?: string
  'aria-roledescription'?: string
  'aria-valuetext'?: string
  'onChange': (value: number) => void
  'onChangeComplete': (value: number) => void
}

export interface HandlerProps {
  size?: HandlerSize
  color?: string
  prefixCls?: string
  disabled?: boolean
  x?: HandlerAxis
  y?: HandlerAxis
}

defineOptions({ name: 'Handler', inheritAttrs: false })

const props = defineProps<HandlerProps>()

// ============================ State =============================
// Keep pending values until completion; controlled props may lag behind.
// A null value means this axis has not changed in the current interaction.
const pendingValues: Record<AxisType, number | null> = { x: null, y: null }
const xInputRef = shallowRef<HTMLInputElement>()
const yInputRef = shallowRef<HTMLInputElement>()

const keyPressing = shallowRef(false)

// Only the active axis is in the tab order; x is the initial axis.
const activeAxis = shallowRef<AxisType | null>(null)

const exposeBothAxes = useMobile()

const getAxis = (axisName: AxisType) => (axisName === 'x' ? props.x : props.y)

// ========================= Axis Helpers =========================
function stepAxis(axisName: AxisType, direction: 1 | -1) {
  const axis = getAxis(axisName)
  if (!axis) {
    return
  }
  const min = Number(axis.min ?? 0)
  const max = Number(axis.max ?? 100)
  const current = pendingValues[axisName] ?? axis.value

  const next = Math.min(max, Math.max(min, Math.round(current) + direction))

  if (next === current) {
    return
  }
  pendingValues[axisName] = next
  axis.onChange(next)
}

// Clear both candidates before notifying consumers to avoid duplicate completion.
function completeInteraction() {
  const xValue = pendingValues.x
  const yValue = pendingValues.y
  pendingValues.x = null
  pendingValues.y = null

  if (xValue !== null) {
    props.x?.onChangeComplete(xValue)
  }
  else if (yValue !== null) {
    props.y?.onChangeComplete(yValue)
  }
}

// ============================ Focus =============================
watch(activeAxis, (axis) => {
  if (axis) {
    const input = axis === 'y' ? yInputRef.value : xInputRef.value
    input?.focus()
  }
}, { flush: 'post' })

// `focusout` bubbles (React's `onBlur`), so it covers both inputs.
function onFocusout(event: FocusEvent) {
  const container = event.currentTarget as HTMLElement
  if (container.contains(event.relatedTarget as Node | null)) {
    return
  }
  keyPressing.value = false

  // Blur can interrupt a key press before keyup.
  completeInteraction()
}

// ======================= Keyboard Events ========================
// Horizontal keys adjust x; vertical keys adjust y, or x for a single-axis slider.
function onInputKeyDown(event: KeyboardEvent) {
  if (!VALUE_KEYS.includes(event.key)) {
    return
  }

  keyPressing.value = true

  switch (event.key) {
    case 'ArrowRight':
      activeAxis.value = 'x'
      stepAxis('x', 1)
      break
    case 'ArrowLeft':
      activeAxis.value = 'x'
      stepAxis('x', -1)
      break
    case 'ArrowUp':
      if (props.y) {
        activeAxis.value = 'y'
        stepAxis('y', 1)
      }
      else {
        activeAxis.value = 'x'
        stepAxis('x', 1)
      }
      break
    case 'ArrowDown':
      if (props.y) {
        activeAxis.value = 'y'
        stepAxis('y', -1)
      }
      else {
        activeAxis.value = 'x'
        stepAxis('x', -1)
      }
      break
    default:
      // Native range behavior handles Home/End/PageUp/PageDown.
      return
  }
  event.preventDefault()
}

function onInputKeyUp(event: KeyboardEvent) {
  if (!VALUE_KEYS.includes(event.key)) {
    return
  }
  keyPressing.value = false
  completeInteraction()
}

// ========================= Input Events =========================
function onInputChange(axisName: AxisType, event: Event) {
  const axis = getAxis(axisName)
  if (!axis) {
    return
  }
  const next = Number((event.target as HTMLInputElement).value)

  if (keyPressing.value) {
    pendingValues[axisName] = next
    axis.onChange(next)
    return
  }

  // Assistive technology changes have no keyup, so complete them immediately.
  axis.onChange(next)
  axis.onChangeComplete(next)
}

function onInputFocus(axisName: AxisType) {
  activeAxis.value = axisName
}

// ======================== Accessibility =========================
// Touch screen readers need both axes exposed without keyboard navigation.
// Desktop keyboard interaction reveals both axes while a value key is held.
const revealBothAxes = computed(() => exposeBothAxes.value || keyPressing.value)

function getInputAttrs(axisName: AxisType, orientation: 'horizontal' | 'vertical') {
  const axis = getAxis(axisName)
  if (!axis) {
    return
  }
  const active = (activeAxis.value || 'x') === axisName
  // Read in any case, for a new object at the end of a key press: the browser may have moved
  // the input itself, and its `value` has to go back if a controlled parent did not follow.
  const reveal = revealBothAxes.value
  return {
    ...omit(axis, ['onChange', 'onChangeComplete']),
    'disabled': props.disabled,
    'aria-orientation': orientation,
    'tabindex': active ? 0 : -1,
    'aria-hidden': !active && !reveal,
  }
}

const xInputAttrs = computed(() => getInputAttrs('x', 'horizontal'))
const yInputAttrs = computed(() => getInputAttrs('y', 'vertical'))
</script>

<template>
  <div
    :class="size === 'small' ? `${prefixCls}-handler ${prefixCls}-handler-sm` : `${prefixCls}-handler`"
    :style="{ position: 'relative', backgroundColor: color }"
    @focusout="onFocusout"
  >
    <input
      v-if="xInputAttrs"
      v-bind="xInputAttrs"
      ref="xInputRef"
      type="range"
      :min="x?.min ?? 0"
      :max="x?.max ?? 100"
      :step="1"
      :class="`${prefixCls}-handler-range`"
      :style="RANGE_INPUT_STYLE"
      @keydown="onInputKeyDown"
      @keyup="onInputKeyUp"
      @input="onInputChange('x', $event)"
      @focus="onInputFocus('x')"
    >
    <input
      v-if="yInputAttrs"
      v-bind="yInputAttrs"
      ref="yInputRef"
      type="range"
      :min="y?.min ?? 0"
      :max="y?.max ?? 100"
      :step="1"
      :class="`${prefixCls}-handler-range`"
      :style="RANGE_INPUT_STYLE"
      @keydown="onInputKeyDown"
      @keyup="onInputKeyUp"
      @input="onInputChange('y', $event)"
      @focus="onInputFocus('y')"
    >
  </div>
</template>
