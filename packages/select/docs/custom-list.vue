<script setup lang="ts">
import type { DisplayValueType } from '../src'
import { provide, shallowRef } from 'vue'
import { BaseSelect } from '../src'
import CustomListOptions from './parts/CustomListOptions.vue'

const displayValues = shallowRef<DisplayValueType[]>([])
// `BaseSelect` gives its list no props
provide('pick', (value: string) => displayValues.value = [{ value, label: value }])
const list = { OptionList: CustomListOptions }
</script>

<template>
  <BaseSelect
    id="custom-list"
    prefix-cls="vc-select"
    :display-values="displayValues"
    :on-display-values-change="(values: DisplayValueType[]) => displayValues = values"
    search-value=""
    :on-search="() => {}"
    :empty-options="false"
    allow-clear
    placeholder="A list of its own"
    :style="{ width: '240px' }"
    v-bind="list"
  />
</template>
