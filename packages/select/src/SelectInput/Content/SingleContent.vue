<script setup lang="ts">
import type { InputRef, SharedContentProps } from '../interface'
import { clsx } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed, shallowRef, watch } from 'vue'
import useBaseProps from '../../hooks/useBaseProps'
import { useSelectContext } from '../../SelectContext'
import { getNodeKey, getTitle } from '../../utils/commonUtil'
import { cloneLabel } from '../../utils/labelUtil'
import { useSelectInputContext } from '../context'
import Input from '../Input.vue'
import Placeholder from './Placeholder.vue'

defineOptions({ name: 'SingleContent', inheritAttrs: false })

const props = defineProps<SharedContentProps>()

const selectInputContext = useSelectInputContext()
const baseProps = useBaseProps()
const selectContext = useSelectContext()
const renderNode = useRenderNode()
const emptyNode = null

const inputChanged = shallowRef(false)
const combobox = computed(() => selectInputContext.value?.mode === 'combobox')
const displayValue = computed(() => selectInputContext.value?.displayValues[0])

// Implement the same logic as the old SingleSelector
const mergedSearchValue = computed(() => {
  if (combobox.value && selectInputContext.value?.activeValue && !inputChanged.value && baseProps.value?.triggerOpen) {
    return selectInputContext.value.activeValue
  }
  return baseProps.value?.showSearch ? selectInputContext.value?.searchValue : ''
})

const optionData = computed(() => {
  const { value: display } = displayValue
  return display && selectContext.value?.flattenOptions?.find(opt => opt.value === display.value)?.data
})

const optionClassName = computed(() => optionData.value?.className || optionData.value?.class)
const hasOptionStyle = computed(() => !!optionClassName.value || !!optionData.value?.style)

const optionTitle = computed(() => {
  if (baseProps.value?.title !== undefined) {
    return baseProps.value.title
  }
  return (optionData.value && getTitle(optionData.value)) || (displayValue.value && getTitle(displayValue.value))
})

watch(
  [combobox, () => selectInputContext.value?.activeValue],
  () => {
    if (combobox.value) {
      inputChanged.value = false
    }
  },
  {
    immediate: true,
  },
)
const inputRef = shallowRef<InputRef>()
defineExpose({
  input: computed(() => inputRef.value?.input),
})

function onInputChange(event: Event) {
  inputChanged.value = true
  props.inputProps.onChange?.(event)
}

function getContentClass() {
  const prefixCls = selectInputContext.value?.prefixCls
  const label = displayValue.value?.label
  const hasValue = label !== null && label !== undefined && String(label).trim() !== ''

  return clsx(
    `${prefixCls}-content`,
    hasValue && `${prefixCls}-content-has-value`,
    mergedSearchValue.value && `${prefixCls}-content-has-search-value`,
    hasOptionStyle.value && `${prefixCls}-content-has-option-style`,
    baseProps.value?.classNames?.content,
  )
}
</script>

<template>
  <div
    :class="getContentClass()"
    :style="baseProps?.styles?.content"
    :title="hasOptionStyle ? undefined : optionTitle"
  >
    <component :is="emptyNode" v-if="selectInputContext?.components?.input" />
    <Placeholder v-else-if="!displayValue" :show="!mergedSearchValue" />
    <div
      v-else-if="hasOptionStyle"
      :class="clsx(`${selectInputContext?.prefixCls}-content-value`, optionClassName)"
      :style="{ ...(mergedSearchValue ? { visibility: 'hidden' } : {}), ...optionData?.style }"
      :title="optionTitle"
    >
      <component :is="renderNode(cloneLabel(displayValue.label))" />
    </div>
    <component :is="renderNode(cloneLabel(displayValue.label))" v-else :key="getNodeKey(displayValue.label)" />
    <Input
      ref="inputRef"
      v-bind="(inputProps as any)"
      :value="mergedSearchValue"
      :max-length="combobox ? selectInputContext?.maxLength : undefined"
      :on-change="onInputChange"
    />
  </div>
</template>
