<script setup lang="ts">
import type { PropType } from 'vue'
import type { HsbaColorType, TransformOffset } from '../interface'
import useEvent from '@v-c/util/dist/hooks/useEvent'
import { computed, ref } from 'vue'
import { Color } from '../color'
import useColorDrag from '../hooks/useColorDrag'
import { calcOffset, calculateColor } from '../util'
import Gradient from './Gradient.vue'
import Handler from './Handler/index.vue'
import Palette from './Palette.vue'
import Transform from './Transform.vue'

defineOptions({ name: 'Slider', inheritAttrs: false })

const props = defineProps({
  prefixCls: {
    type: String,
    required: true,
  },
  colors: {
    type: Array as PropType<{ percent: number, color: string }[]>,
    required: true,
  },
  min: Number,
  max: Number,
  ariaLabel: String,
  value: {
    type: Number,
    required: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  onChange: Function,
  onChangeComplete: Function,
  type: {
    type: String as PropType<HsbaColorType>,
    required: true,
  },
  color: {
    type: Object as PropType<Color>,
    required: true,
  },
})
const emit = defineEmits(['change', 'changeComplete'])

const sliderRef = ref()
const transformRef = ref()
let latestColor = props.color

const getValue = (c: Color) => props.type === 'hue' ? c.getHue() : c.a * 100

const onDragChange = useEvent((offsetValue: TransformOffset) => {
  const calcColor = calculateColor({
    offset: offsetValue,
    targetRef: transformRef,
    containerRef: sliderRef,
    color: props.color,
    type: props.type,
  })

  latestColor = calcColor
  emit('change', getValue(calcColor))
})

const [offset, dragStartHandle] = useColorDrag({
  color: () => props.color,
  targetRef: transformRef,
  containerRef: sliderRef,
  calculate: () => calcOffset(props.color, props.type),
  onDragChange,
  onDragChangeComplete() {
    emit('changeComplete', getValue(latestColor))
  },
  direction: 'x',
  disabledDrag: () => props.disabled,
})

const handleColor = computed(() => {
  if (props.type === 'hue') {
    const hsb = props.color.toHsb()
    hsb.s = 1
    hsb.b = 1
    hsb.a = 1

    const lightColor = new Color(hsb)
    return lightColor
  }

  return props.color
})

const onHandleChange = (value: number) => emit('change', value)
const onHandleChangeComplete = (value: number) => emit('changeComplete', value)

const axis = computed(() => {
  // A new object for every color, even with the same value: the browser has moved the input
  // already when a controlled parent answers with the value from before.
  void props.color
  return {
    'aria-label': props.ariaLabel,
    'min': props.min,
    'max': props.max,
    'value': props.value,
    'onChange': onHandleChange,
    'onChangeComplete': onHandleChangeComplete,
  }
})

// ========================= Gradient =========================
const gradientList = computed(() => props.colors.map(info => `${info.color} ${info.percent}%`))
</script>

<template>
  <div
    ref="sliderRef"
    :class="`${prefixCls}-slider ${prefixCls}-slider-${type}`"
    @mousedown="dragStartHandle"
    @touchstart="dragStartHandle"
    v-bind="$attrs"
  >
    <Palette :prefix-cls="prefixCls">
      <Transform ref="transformRef" :x="offset.x" :y="offset.y">
        <Handler
          size="small"
          :color="handleColor.toHexString()"
          :prefix-cls="prefixCls"
          :disabled="disabled"
          :x="axis"
        />
      </Transform>
      <Gradient :colors="gradientList" :type="type" :prefix-cls="prefixCls" />
    </Palette>
  </div>
</template>
