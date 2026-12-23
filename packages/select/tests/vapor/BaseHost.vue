<script setup lang="ts">
import type { DisplayValueType } from '../../src'
import { shallowRef } from 'vue'
import { BaseSelect } from '../../src'
import List from './List.vue'

defineProps<{ show: boolean, options?: Record<string, any> }>()

const select = shallowRef()
const searchValue = shallowRef('')
const displayValues = shallowRef<DisplayValueType[]>([{ value: 'x', label: 'X' }, { value: 'y', label: 'Y' }])
defineExpose({ select, searchValue, displayValues })
</script>

<template>
  <BaseSelect
    v-if="show"
    id="base"
    ref="select"
    prefix-cls="x"
    class="outer"
    show-search
    :display-values="displayValues"
    :on-display-values-change="(values: DisplayValueType[]) => displayValues = values"
    :search-value="searchValue"
    :on-search="(value: string) => searchValue = value"
    :empty-options="false"
    v-bind="{ OptionList: List, ...options }"
  />
</template>
