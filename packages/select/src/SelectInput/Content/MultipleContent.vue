<script setup lang="ts">
import type { DisplayValueType } from '../../interface'
import type { InputRef, SharedContentProps } from '../interface'
import Overflow from '@v-c/overflow'
import createNode from '@v-c/util/dist/createNode'
import { computed, shallowRef } from 'vue'
import useBaseProps from '../../hooks/useBaseProps'
import { isValidCount } from '../../utils/valueUtil'
import { useSelectInputContext } from '../context'
import Input from '../Input.vue'
import Placeholder from './Placeholder.vue'
import SelectorItem from './SelectorItem.vue'
import useSelectorNodes from './useSelectorNodes'

defineOptions({ name: 'MultipleContent', inheritAttrs: false })

const props = defineProps<SharedContentProps>()

const EMPTY_VALUES: DisplayValueType[] = []

const selectInputContext = useSelectInputContext()
const baseProps = useBaseProps()

const inputRef = shallowRef<InputRef>()

const displayValues = computed(() => selectInputContext.value?.displayValues ?? EMPTY_VALUES)

defineExpose({
  input: computed(() => inputRef.value?.input as any),
})

function itemKey(value: DisplayValueType) {
  return value.key ?? value.value ?? ''
}

// ====================== Search ======================
const inputValue = computed(() => {
  const { showSearch, triggerOpen, autoClearSearchValue } = baseProps.value ?? {}
  const { mode, searchValue } = selectInputContext.value ?? {}
  // Apply autoClearSearchValue logic: when dropdown is closed and autoClearSearchValue is not false (default true), clear search value
  if (!showSearch || (!triggerOpen && mode === 'multiple' && autoClearSearchValue !== false)) {
    return ''
  }
  return searchValue || ''
})

function getInputProps(): Record<string, any> {
  const { showSearch, disabled, maxCount } = baseProps.value ?? {}
  // The input must not take text either at maxCount, see https://github.com/antdv-next/antdv-next/issues/529
  const reachedMaxCount = selectInputContext.value?.mode !== 'combobox'
    && isValidCount(maxCount)
    && displayValues.value.length >= maxCount!

  return {
    disabled: disabled ?? false,
    readOnly: !showSearch || !!disabled || reachedMaxCount,
    ...props.inputProps,
    value: inputValue.value,
    syncWidth: true,
  }
}

// ===================== Overflow =====================
const selectorNodes = useSelectorNodes(inputRef, getInputProps)

const renderPlaceholder = () => createNode(Placeholder)

function getOverflowProps(): any {
  const { classNames, styles, maxTagCount } = baseProps.value ?? {}
  return {
    prefixCls: `${selectInputContext.value?.prefixCls ?? ''}-content`,
    class: classNames?.content,
    style: styles?.content,
    prefix: !displayValues.value.length && !inputValue.value ? renderPlaceholder : null,
    data: displayValues.value,
    itemKey,
    maxCount: maxTagCount,
  }
}
</script>

<template>
  <Overflow
    v-if="selectorNodes"
    v-bind="getOverflowProps()"
    :render-item="selectorNodes.renderItem"
    :render-rest="selectorNodes.renderRest"
    :suffix="selectorNodes.renderInput"
  />
  <Overflow v-else v-bind="getOverflowProps()">
    <template #item="{ item, index }">
      <SelectorItem :item="item" :index="index" />
    </template>
    <template #rest="{ omittedItems }">
      <SelectorItem :omitted-values="omittedItems" />
    </template>
    <template #suffix>
      <Input ref="inputRef" v-bind="getInputProps()" />
    </template>
  </Overflow>
</template>
