<script setup lang="ts">
import type { PropType } from 'vue'
import type { Color as ColorType } from './color'
import type { BaseSliderProps, ColorGenInput, ColorPickerLocale, ColorPickerProps, ColorValueType, HsbaColorType } from './interface'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed } from 'vue'
import { Color } from './color'
import Panel from './components/Panel.vue'
import useColorState from './hooks/useColorState'
import useComponent from './hooks/useComponent'
import { ColorPickerPrefixCls, defaultColor, formatColorValue, HUE_COLORS, mergeLocale } from './util'

defineOptions({ name: 'ColorPicker', inheritAttrs: false })

const props = defineProps({
  value: {
    type: [String, Number, Object] as PropType<ColorGenInput>,
  },
  defaultValue: {
    type: [String, Number, Object] as PropType<ColorGenInput>,
  },
  valueFormat: {
    type: [String, Function] as PropType<ColorPickerProps['valueFormat']>,
  },
  prefixCls: {
    type: String,
  },
  onChange: {
    type: Function,
  },
  onChangeComplete: {
    type: Function,
  },
  disabledAlpha: Boolean,
  disabled: Boolean,
  panelRender: Function as PropType<ColorPickerProps['panelRender']>,
  components: Object,
  locale: Object as PropType<ColorPickerLocale>,
})
const emit = defineEmits(['change', 'changeComplete', 'update:value'])

// ============================ Color =============================
const [colorValue, setColorValue] = useColorState(
  props.defaultValue || props.defaultValue === 0 ? props.defaultValue : defaultColor,
  () => props.value,
)

const mergedLocale = computed(() => mergeLocale(props.locale))

const alphaColor = computed(() => colorValue.value.setA(1).toRgbString())

function formatOutput(nextColor: ColorType): ColorValueType {
  return formatColorValue(nextColor, props.valueFormat)
}

// ============================ Events ============================
function handleChange(
  data: any,
  type?: { type?: HsbaColorType, value?: number },
) {
  if (props.value === undefined) {
    setColorValue(data)
  }
  const formattedValue = formatOutput(data)
  emit('change', formattedValue, type)
  emit('update:value', formattedValue)
}

// Convert
const getHueColor = (hue: number) => new Color(colorValue.value.setHue(hue))

const getAlphaColor = (alpha: number) => new Color(colorValue.value.setA(alpha / 100))

// Slider change
function onHueChange(hue: number) {
  handleChange(getHueColor(hue), { type: 'hue', value: hue })
}

function onAlphaChange(alpha: number) {
  handleChange(getAlphaColor(alpha), { type: 'alpha', value: alpha })
}

// Complete
function triggerChangeComplete(
  nextColor: ColorType,
  info?: { type?: HsbaColorType, value?: number },
) {
  emit('changeComplete', formatOutput(nextColor), info)
}

function onHueChangeComplete(hue: number) {
  triggerChangeComplete(getHueColor(hue), { type: 'hue', value: hue })
}

function onAlphaChangeComplete(alpha: number) {
  triggerChangeComplete(getAlphaColor(alpha), { type: 'alpha', value: alpha })
}

function onPickerChangeComplete(nextColor: any) {
  triggerChangeComplete(nextColor)
}

// ============================ Panel =============================
const mergedPrefixCls = computed(() => props.prefixCls ?? ColorPickerPrefixCls)

const pickerProps = computed(() => ({
  prefixCls: mergedPrefixCls.value,
  disabled: props.disabled,
  color: colorValue.value,
  locale: mergedLocale.value,
  onChange: handleChange,
  onChangeComplete: onPickerChangeComplete,
}))

// Objects with the names of the props: `components.slider` may be a component that declares none.
const hueProps = computed<BaseSliderProps>(() => ({
  'prefixCls': mergedPrefixCls.value,
  'disabled': props.disabled,
  'color': colorValue.value,
  'type': 'hue',
  'colors': HUE_COLORS,
  'max': 359,
  'value': colorValue.value.getHue(),
  'onChange': onHueChange,
  'onChangeComplete': onHueChangeComplete,
  'aria-label': mergedLocale.value.hue,
}))

const alphaProps = computed<BaseSliderProps | undefined>(() => props.disabledAlpha
  ? undefined
  : {
      'prefixCls': mergedPrefixCls.value,
      'disabled': props.disabled,
      'color': colorValue.value,
      'type': 'alpha',
      'colors': [
        { percent: 0, color: 'rgba(255, 0, 4, 0)' },
        { percent: 100, color: alphaColor.value },
      ],
      'value': colorValue.value.a * 100,
      'onChange': onAlphaChange,
      'onChangeComplete': onAlphaChangeComplete,
      'aria-label': mergedLocale.value.alpha,
    })

const panelProps = computed(() => {
  const [slider] = useComponent(props.components)
  return {
    prefixCls: mergedPrefixCls.value,
    color: colorValue.value.toRgbString(),
    slider,
    pickerProps: pickerProps.value,
    hueProps: hueProps.value,
    alphaProps: alphaProps.value,
  }
})

const renderNode = useRenderNode()
const renderPanel = () => props.panelRender!(createNode(Panel, () => panelProps.value))
</script>

<template>
  <div
    :class="[`${mergedPrefixCls}-panel`, $attrs.class, disabled && `${mergedPrefixCls}-panel-disabled`]"
    v-bind="$attrs"
  >
    <component :is="renderNode(renderPanel)" v-if="typeof panelRender === 'function'" />
    <Panel v-else v-bind="panelProps" />
  </div>
</template>
