<script setup lang="ts">
import { inject, shallowRef } from 'vue'
import { useBaseProps } from '../../src'

const VALUES = ['circle', 'square', 'triangle']
const baseProps = useBaseProps()
const onPick = inject<(value: string) => void>('pick')
const active = shallowRef(0)

function pick(index: number) {
  onPick?.(VALUES[index])
  baseProps.value?.toggleOpen(false)
}

defineExpose({
  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp')
      active.value = (active.value + (event.key === 'ArrowDown' ? 1 : VALUES.length - 1)) % VALUES.length
    else if (event.key === 'Enter')
      pick(active.value)
  },
  onKeyUp() {},
  scrollTo(index: number) {
    active.value = index
  },
})
</script>

<template>
  <div :style="{ padding: '8px' }" @mousedown.prevent>
    <button v-for="(value, index) in VALUES" :key="value" type="button" :style="{ outline: index === active ? '1px solid blue' : '' }" @click="pick(index)">
      {{ value }}
    </button>
  </div>
</template>
