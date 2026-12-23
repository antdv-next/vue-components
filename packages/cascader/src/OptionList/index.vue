<script setup lang="ts">
import type { RefOptionListProps } from '@v-c/select'
import { useBaseProps } from '@v-c/select'
import { shallowRef } from 'vue'
import RawOptionList from './List.vue'

defineOptions({ name: 'OptionList', inheritAttrs: false })

const baseProps = useBaseProps()
const listRef = shallowRef<RefOptionListProps | null>(null)

defineExpose({
  onKeyDown: (event: KeyboardEvent) => listRef.value?.onKeyDown(event),
  onKeyUp: (event: KeyboardEvent) => listRef.value?.onKeyUp(event),
})
</script>

<template>
  <RawOptionList
    ref="listRef"
    :prefix-cls="baseProps?.prefixCls ?? ''"
    :multiple="baseProps?.multiple"
    :search-value="baseProps?.searchValue"
    :toggle-open="baseProps?.toggleOpen ?? (() => {})"
    :not-found-content="baseProps?.notFoundContent"
    :direction="baseProps?.direction"
    :open="baseProps?.open"
    :disabled="baseProps?.disabled"
    :lock-options="baseProps?.lockOptions"
  />
</template>
