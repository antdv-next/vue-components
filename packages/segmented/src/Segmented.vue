<script setup lang="ts">
import type { ChangeEvent } from '@v-c/util/dist/EventInterface'
import type { InternalSegmentedOptionProps, OptionHandlers, SegmentedLabeledOption, SegmentedProps, SegmentedRawOption, SegmentedValue } from './interface'
import { clsx } from '@v-c/util/dist/classnames'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed, nextTick, shallowRef, useAttrs, watch } from 'vue'
import InternalSegmentedOption from './InternalSegmentedOption.vue'
import MotionThumb from './MotionThumb.vue'
import { normalizeOptions, originRender } from './util'

defineOptions({ name: 'Segmented', inheritAttrs: false })

const props = withDefaults(defineProps<SegmentedProps>(), {
  prefixCls: 'vc-segmented',
  options: () => [],
  motionName: 'thumb-motion',
  itemRender: originRender,
  disabled: undefined,
  vertical: undefined,
})

const attrs = useAttrs()
const renderNode = useRenderNode()
const containerRef = shallowRef<HTMLDivElement>()
const segmentedOptions = computed(() => {
  return normalizeOptions(props.options ?? [])
})

const internalValue = shallowRef<SegmentedRawOption | undefined>(
  props.defaultValue ?? segmentedOptions.value[0]?.value,
)
const mergedValue = computed(() => props.value ?? internalValue.value)
const controlRerender = shallowRef(0)

watch(() => props.value, (value) => {
  if (value === undefined) {
    internalValue.value = value
  }
})
// ======================= Change ========================
const thumbShow = shallowRef(false)
function handleChange(_event: ChangeEvent, val: SegmentedRawOption) {
  const prevControlledValue = props.value
  if (prevControlledValue === undefined) {
    internalValue.value = val
  }
  props.onChange?.(val)
  if (prevControlledValue !== undefined) {
    nextTick(() => {
      if (props.value === prevControlledValue && props.value !== val) {
        controlRerender.value += 1
      }
    })
  }
}

// ======================= Focus ========================

const isKeyboard = shallowRef(false)
const isFocused = shallowRef(true)
function handleFocus() {
  isFocused.value = true
}
function handleBlur() {
  isFocused.value = false
}
function handleMouseDown() {
  isKeyboard.value = false
}
// capture keyboard tab interaction for correct focus style
function handleKeyUp(event: KeyboardEvent) {
  if (event.key === 'Tab') {
    isKeyboard.value = true
  }
}
// ======================= Keyboard ========================
function onOffset(offset: number) {
  const validOptions = segmentedOptions.value.filter(
    option => option.value === mergedValue.value || !option.disabled,
  )

  const currentIndex = validOptions.findIndex(
    option => option?.value === mergedValue.value,
  )

  const total = validOptions.length
  const nextIndex = (currentIndex + offset + total) % total
  const nextOption = validOptions[nextIndex]
  if (nextOption && nextOption.value !== mergedValue.value) {
    handleChange(null as any, nextOption.value)
  }
}

function handleKeyDown(event: KeyboardEvent) {
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowUp':
      onOffset(-1)
      break
    case 'ArrowRight':
    case 'ArrowDown':
      onOffset(1)
      break
  }
}

// ======================== Motion ========================
function getValueIndex(val: SegmentedValue) {
  return segmentedOptions.value.findIndex(n => n.value === val)
}
function onMotionStart() {
  thumbShow.value = true
}
function onMotionEnd() {
  thumbShow.value = false
}

// ======================== Render ========================
// Destructuring also tracks `attrs`: the Virtual DOM does not track listing keys.
const divProps = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

function getClass() {
  const { prefixCls } = props
  return [
    prefixCls,
    props.direction === 'rtl' && `${prefixCls}-rtl`,
    props.disabled && `${prefixCls}-disabled`,
    props.vertical && `${prefixCls}-vertical`,
    attrs.class,
    // Always has been there twice. Snapshots depend on it.
    attrs.class,
  ] as any
}

const handlers: OptionHandlers = {
  onChange: handleChange,
  onFocus: handleFocus,
  onBlur: handleBlur,
  onKeyDown: handleKeyDown,
  onKeyUp: handleKeyUp,
  onMouseDown: handleMouseDown,
}

/** Anything else that an option holds is for its element. */
const optionAttrs = computed(() => segmentedOptions.value.map((option) => {
  const { label: _label, value: _value, title: _title, disabled: _disabled, class: _class, ...rest } = option
  return rest
}))

function getOptionClass(option: SegmentedLabeledOption) {
  const { prefixCls } = props
  const selected = option.value === mergedValue.value
  return clsx(
    option.class,
    option.class,
    `${prefixCls}-item`,
    props.classNames?.item,
    selected && !thumbShow.value && `${prefixCls}-item-selected`,
    selected && `${prefixCls}-item-selected-text`,
    selected && isFocused.value && isKeyboard.value && `${prefixCls}-item-focused`,
  )
}

function getOptionProps(option: SegmentedLabeledOption): InternalSegmentedOptionProps {
  return {
    prefixCls: props.prefixCls,
    classNames: props.classNames,
    styles: props.styles,
    data: option,
    inputName: props.name,
    inputDisabled: !!props.disabled || !!option.disabled,
    inputChecked: option.value === mergedValue.value,
    handlers,
  }
}

/**
 * What `itemRender` returns gets the attributes, so the node only has all of them if it is
 * returned as it is. In Vapor they would not reach a component, so they stay with the node.
 */
const isVapor = !!(InternalSegmentedOption as any).__vapor

function getItemAttrs(option: SegmentedLabeledOption, index: number) {
  const { style, ...rest } = optionAttrs.value[index] as Record<string, any>
  return { class: getOptionClass(option), style: [style, props.styles?.item], ...rest }
}

function renderOption(option: SegmentedLabeledOption, index: number) {
  return props.itemRender?.(createNode(InternalSegmentedOption, () => {
    const itemAttrs = getItemAttrs(option, index)
    const originAttrs = isVapor ? itemAttrs : { originClass: itemAttrs.class, originStyle: itemAttrs.style }
    return { ...getOptionProps(option), ...originAttrs }
  }), { item: option })
}
</script>

<template>
  <div
    ref="containerRef"
    role="radiogroup"
    aria-label="segmented control"
    :tabindex="disabled ? undefined : 0"
    :style="$attrs.style as any"
    :aria-orientation="vertical ? 'vertical' : 'horizontal'"
    v-bind="divProps"
    :class="getClass()"
  >
    <div :class="`${prefixCls}-group`">
      <MotionThumb
        :vertical="vertical"
        :prefix-cls="prefixCls"
        :value="mergedValue as any"
        :container-ref="containerRef!"
        :motion-name="`${prefixCls}-${motionName}`"
        :direction="direction"
        :get-value-index="getValueIndex"
        :on-motion-start="onMotionStart"
        :on-motion-end="onMotionEnd"
      />
      <template v-if="itemRender === originRender">
        <InternalSegmentedOption
          v-for="(option, index) in segmentedOptions"
          v-bind="optionAttrs[index]"
          :key="`${option.value}-${controlRerender}`"
          :class="getOptionClass(option)"
          :style="styles?.item"
          :prefix-cls="prefixCls"
          :class-names="classNames"
          :styles="styles"
          :data="option"
          :input-name="name"
          :input-disabled="!!disabled || !!option.disabled"
          :input-checked="option.value === mergedValue"
          :handlers="handlers"
        />
      </template>
      <template v-else>
        <component
          :is="renderNode(renderOption, option, index)"
          v-for="(option, index) in segmentedOptions"
          v-bind="isVapor ? {} : getItemAttrs(option, index)"
          :key="`${option.value}-${controlRerender}`"
        />
      </template>
    </div>
  </div>
</template>
