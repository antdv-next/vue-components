<script setup lang="ts">
import type { InternalSegmentedOptionProps } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import useStable from '@v-c/util/dist/hooks/useStable'
import { computed, useAttrs } from 'vue'

defineOptions({ name: 'InternalSegmentedOption', inheritAttrs: false })

const props = withDefaults(defineProps<InternalSegmentedOptionProps>(), {
  inputDisabled: undefined,
  inputChecked: undefined,
})

const attrs = useAttrs()
const renderNode = useRenderNode()
const getLabel = useStable(() => props.data.label)

function handleChange(event: Event) {
  if (props.inputDisabled) {
    return
  }
  props.handlers.onChange(event as any, props.data.value)
}

// Destructuring also tracks `attrs`: the Virtual DOM does not track listing keys.
const labelAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

function getClass() {
  const { originClass = attrs.class, inputDisabled } = props
  // `attrs.class` has always been there twice as soon as there is another class
  return [
    originClass,
    inputDisabled && `${props.prefixCls}-item-disabled`,
    (inputDisabled || originClass !== attrs.class) && attrs.class,
  ] as any
}
</script>

<template>
  <label
    :class="getClass()"
    :style="[originStyle, $attrs.style as any]"
    v-bind="labelAttrs"
    @mousedown="handlers.onMouseDown"
  >
    <input
      :name="inputName"
      :class="`${prefixCls}-item-input`"
      type="radio"
      :disabled="inputDisabled"
      :checked="inputChecked"
      @change="handleChange"
      @focus="handlers.onFocus"
      @blur="handlers.onBlur"
      @keydown="handlers.onKeyDown"
      @keyup="handlers.onKeyUp"
    >
    <div
      :class="[`${prefixCls}-item-label`, classNames?.label]"
      :title="data.title"
      :style="styles?.label"
    >
      <component :is="renderNode(getLabel())" />
    </div>
  </label>
</template>
