<script setup lang="ts">
import type { RateProps } from './interface'
import { clsx } from '@v-c/util'
import useControlled from '@v-c/util/dist/hooks/useControlled'
import KeyCode from '@v-c/util/dist/KeyCode'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { getAttrStyleAndClass } from '@v-c/util/dist/props-util'
import { computed, onMounted, shallowRef, useAttrs } from 'vue'
import Star from './Star.vue'
import StarRender from './StarRender.vue'
import { getOffsetLeft } from './util'

defineOptions({ name: 'Rate', inheritAttrs: false })

const props = withDefaults(defineProps<RateProps>(), {
  prefixCls: 'vc-rate',
  count: 5,
  allowHalf: false,
  allowClear: true,
  keyboard: true,
  character: '★',
  direction: 'ltr',
  tabIndex: 0,
  autoFocus: undefined,
  disabled: undefined,
})

const attrs = useAttrs()

const rateRef = shallowRef<HTMLUListElement | null>(null)

function triggerFocus() {
  if (!props.disabled) {
    rateRef.value?.focus()
  }
}

function triggerBlur() {
  if (!props.disabled) {
    rateRef.value?.blur()
  }
}

defineExpose({
  focus: triggerFocus,
  blur: triggerBlur,
})

const [state, setStateValue] = useControlled(() => props.value, props.defaultValue || 0)

let cleanedValue: number | null = null

/** What `characterRender` returns may be around the star. */
function getStarElement(event: Event) {
  let element = event.currentTarget as HTMLElement
  while (element.parentElement && element.parentElement !== rateRef.value)
    element = element.parentElement
  return element
}

function getStarValue(index: number, event: MouseEvent | KeyboardEvent) {
  const { direction, allowHalf } = props
  const reverse = direction === 'rtl'
  let starValue = index + 1
  if (allowHalf) {
    // There is none for a key, which selects the whole star
    const x = (event as MouseEvent).pageX
    const starEle = getStarElement(event)
    const leftDis = getOffsetLeft(starEle)
    const width = starEle.clientWidth
    if (reverse && x - leftDis > width / 2) {
      starValue -= 0.5
    }
    else if (!reverse && x - leftDis < width / 2) {
      starValue -= 0.5
    }
  }
  return starValue
}

function changeValue(nextValue: number) {
  setStateValue(nextValue)
  props.onChange?.(nextValue)
}

const focused = shallowRef(false)

function onInternalFocus() {
  if (props.disabled)
    return
  focused.value = true
  props.onFocus?.()
}

function onInternalBlur() {
  if (props.disabled)
    return
  focused.value = false
  props.onBlur?.()
}

// =========================== Hover ============================
const hoverValue = shallowRef<number | null>(null)

function onHover(event: MouseEvent, index: number) {
  const nextHoverValue = getStarValue(index, event)
  if (nextHoverValue !== cleanedValue) {
    hoverValue.value = nextHoverValue
    cleanedValue = null
  }
  props.onHoverChange?.(nextHoverValue)
}

function onMouseLeaveCallback(event?: MouseEvent) {
  if (!props.disabled) {
    hoverValue.value = null
    cleanedValue = null
    props.onHoverChange?.(undefined as any)
  }
  if (event) {
    props.onMouseLeave?.(event as any)
  }
}

function onClick(event: MouseEvent | KeyboardEvent, index: number) {
  const newValue = getStarValue(index, event)
  const isReset = props.allowClear && newValue === state.value
  onMouseLeaveCallback()
  changeValue(isReset ? 0 : newValue)
  cleanedValue = isReset ? newValue : null
}

function onInternalKeyDown(event: KeyboardEvent) {
  const { keyboard, count, direction, allowHalf, disabled } = props
  if (disabled)
    return
  const { keyCode } = event
  const value = state.value!
  const reverse = direction === 'rtl'
  const step = allowHalf ? 0.5 : 1

  if (keyboard) {
    if (keyCode === KeyCode.RIGHT && value < count && !reverse) {
      changeValue(value + step)
      event.preventDefault()
    }
    else if (keyCode === KeyCode.LEFT && value > 0 && !reverse) {
      changeValue(value - step)
      event.preventDefault()
    }
    else if (keyCode === KeyCode.RIGHT && value > 0 && reverse) {
      changeValue(value - step)
      event.preventDefault()
    }
    else if (keyCode === KeyCode.LEFT && value < count && reverse) {
      changeValue(value + step)
      event.preventDefault()
    }
  }

  props.onKeyDown?.(event)
}

onMounted(() => {
  if (props.autoFocus) {
    triggerFocus()
  }
})

const rootAttrs = computed(() => {
  const { className, style, restAttrs } = getAttrStyleAndClass(attrs)
  const { prefixCls, disabled, direction } = props
  return {
    class: clsx(prefixCls, className, {
      [`${prefixCls}-disabled`]: disabled,
      [`${prefixCls}-rtl`]: direction === 'rtl',
    }),
    style,
    tabindex: disabled ? -1 : props.tabIndex,
    ...pickAttrs(restAttrs, { aria: true, data: true, attr: true }),
  }
})
</script>

<template>
  <ul
    :id="id"
    ref="rateRef"
    v-bind="rootAttrs"
    @mouseleave="onMouseLeaveCallback"
    @focus="onInternalFocus"
    @blur="onInternalBlur"
    @keydown="onInternalKeyDown"
  >
    <template v-if="characterRender">
      <StarRender
        v-for="(_, index) in Array.from({ length: count })"
        :key="index"
        :index="index"
        :count="count"
        :disabled="disabled"
        :prefix-cls="`${prefixCls}-star`"
        :allow-half="allowHalf"
        :value="hoverValue ?? state"
        :on-click="onClick"
        :on-hover="onHover"
        :character="character"
        :character-render="characterRender"
        :focused="focused"
      />
    </template>
    <template v-else>
      <Star
        v-for="(_, index) in Array.from({ length: count })"
        :key="index"
        :index="index"
        :count="count"
        :disabled="disabled"
        :prefix-cls="`${prefixCls}-star`"
        :allow-half="allowHalf"
        :value="hoverValue ?? state"
        :on-star-click="onClick"
        :on-hover="onHover"
        :character="character"
        :focused="focused"
      />
    </template>
  </ul>
</template>
