<script setup lang="ts">
import type { PropType } from 'vue'
import type { Color } from '../color'
import type { BaseColorPickerProps, ColorPickerLocale, TransformOffset } from '../interface'
import useEvent from '@v-c/util/dist/hooks/useEvent'
import { computed, ref } from 'vue'
import useColorDrag from '../hooks/useColorDrag'
import { calcOffset, calculateColor, generateColor, mergeLocale } from '../util'
import Handler from './Handler/index.vue'
import Palette from './Palette.vue'
import Transform from './Transform.vue'

export type PickerProps = BaseColorPickerProps

defineOptions({ name: 'Picker', inheritAttrs: false })

const props = defineProps({
  color: {
    type: Object as PropType<BaseColorPickerProps['color']>,
    required: true,
  },
  prefixCls: {
    type: String,
    required: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  locale: Object as PropType<ColorPickerLocale>,
  onChange: Function,
  onChangeComplete: Function,
})
const emit = defineEmits(['change', 'changeComplete'])

// ============================ State =============================
const pickerRef = ref()
const transformRef = ref()
// Pending color during an interaction; null restores the controlled value.
let pendingColor: Color | null = null

// ============================ Color =============================
const getLatestColor = () => pendingColor ?? props.color

function completeColor() {
  const latest = getLatestColor()
  pendingColor = null
  emit('changeComplete', latest)
}

// Drop the pending color so later interactions start from the controlled value.
function cancelColor() {
  pendingColor = null
}

// ============================= Drag =============================
const onDragChange = useEvent((offsetValue: TransformOffset) => {
  const calcColor = calculateColor({
    offset: offsetValue,
    targetRef: transformRef,
    containerRef: pickerRef,
    color: props.color,
  })
  pendingColor = calcColor
  emit('change', calcColor)
})

const [offset, dragStartHandle] = useColorDrag({
  color: () => props.color,
  containerRef: pickerRef,
  targetRef: transformRef,
  calculate: () => calcOffset(props.color),
  onDragChange,
  onDragChangeComplete: completeColor,
  onDragCancel: cancelColor,
  disabledDrag: () => props.disabled,
})

// =========================== Keyboard ===========================
// Preserve both axes when key presses precede the parent's next render.
function changeColor(channel: 's' | 'b', percent: number) {
  const next = generateColor({
    ...getLatestColor().toHsb(),
    [channel]: percent / 100,
  })
  pendingColor = next
  emit('change', next)
}

const changeSaturation = (percent: number) => changeColor('s', percent)
const changeBrightness = (percent: number) => changeColor('b', percent)

// ============================= Axes =============================
// Fall back to the default labels when `Picker` is used on its own.
const mergedLocale = computed(() => mergeLocale(props.locale))
const hsb = computed(() => props.color.toHsb())

const xAxis = computed(() => {
  const locale = mergedLocale.value
  const saturation = Math.round(hsb.value.s * 100)
  return {
    'aria-label': locale.picker,
    'aria-roledescription': locale.pickerDescription,
    'aria-valuetext': `${locale.saturation}: ${saturation}%`,
    'value': saturation,
    'onChange': changeSaturation,
    'onChangeComplete': completeColor,
  }
})

const yAxis = computed(() => {
  const locale = mergedLocale.value
  const brightness = Math.round(hsb.value.b * 100)
  return {
    'aria-label': locale.picker,
    'aria-roledescription': locale.pickerDescription,
    'aria-valuetext': `${locale.brightness}: ${brightness}%`,
    'value': brightness,
    'onChange': changeBrightness,
    'onChangeComplete': completeColor,
  }
})
</script>

<template>
  <div
    ref="pickerRef"
    :class="`${prefixCls}-select`"
    @mousedown="dragStartHandle"
    @touchstart="dragStartHandle"
    v-bind="$attrs"
  >
    <Palette :prefix-cls="prefixCls">
      <Transform ref="transformRef" :x="offset.x" :y="offset.y">
        <Handler
          :color="color.toRgbString()"
          :prefix-cls="prefixCls"
          :disabled="disabled"
          :x="xAxis"
          :y="yAxis"
        />
      </Transform>
      <div
        :class="`${prefixCls}-saturation`"
        :style="{
          backgroundColor: `hsl(${hsb.h},100%, 50%)`,
          backgroundImage: 'linear-gradient(0deg, #000, transparent),linear-gradient(90deg, #fff, hsla(0, 0%, 100%, 0))',
        }"
      />
    </Palette>
  </div>
</template>
