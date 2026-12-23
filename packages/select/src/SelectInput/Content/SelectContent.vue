<script setup lang="ts">
import type { InputRef, SharedContentProps } from '../interface'
import { computed, shallowRef } from 'vue'
import useBaseProps from '../../hooks/useBaseProps'
import { useSelectInputContext } from '../context'
import MultipleContent from './MultipleContent.vue'
import SingleContent from './SingleContent.vue'

defineOptions({ name: 'SelectContent', inheritAttrs: false })

const selectInputContext = useSelectInputContext()
const baseProps = useBaseProps()

const inputRef = shallowRef<InputRef>()

defineExpose({
  input: computed(() => inputRef.value?.input as any),
})

const sharedInputProps = computed<SharedContentProps['inputProps']>(() => ({
  onKeyDown: selectInputContext.value?.onInputKeyDown,
  readonly: !baseProps.value?.showSearch,
  tabindex: baseProps.value?.tabIndex,
}))
</script>

<template>
  <MultipleContent v-if="selectInputContext?.multiple" ref="inputRef" :input-props="sharedInputProps" />
  <SingleContent v-else ref="inputRef" :input-props="sharedInputProps" />
</template>
