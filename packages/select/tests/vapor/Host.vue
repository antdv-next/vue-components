<script setup lang="ts">
import { reactive, shallowRef } from 'vue'
import Select from '../../src'

defineProps<{ show: boolean }>()

const value = shallowRef<string[]>(['a'])
const options = reactive([{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }])
const select = shallowRef()
const cleared = shallowRef(0)
defineExpose({ select, value, options, cleared })
</script>

<template>
  <Select
    v-if="show"
    ref="select"
    mode="multiple"
    allow-clear
    :virtual="false"
    :value="value"
    :options="options"
    @change="value = $event"
    @clear="cleared++"
  />
</template>
