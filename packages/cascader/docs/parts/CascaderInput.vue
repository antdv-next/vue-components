<script setup lang="ts">
import type { CascaderProps } from '../../src'
import type { Option2 } from '../utils'
import Cascader from '../../src'
import { arrayTreeFilter } from '../utils'

const props = defineProps<{
  value?: string[]
  options: Option2[]
  placeholder?: string
}>()

const emit = defineEmits<{ change: [value: string[]] }>()

const onChange: CascaderProps['onChange'] = (value) => {
  emit('change', value as string[])
}

function getLabel() {
  const value = props.value || []
  return arrayTreeFilter(props.options, (o, level) => o.value === value[level])
    .map(o => o.label)
    .join(', ')
}
</script>

<template>
  <Cascader :value="value" :options="options" :placeholder="placeholder" @change="onChange">
    <input :placeholder="placeholder" :value="getLabel()" readonly>
  </Cascader>
</template>
