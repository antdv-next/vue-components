<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { useBaseProps } from '../../src'

/** A list of its own for `BaseSelect`, driven by the keyboard methods that it exposes */
const VALUES = ['x', 'y', 'z']
const baseProps = useBaseProps()
const active = shallowRef(0)
const values = computed(() => VALUES.filter(value => value.includes(baseProps.value?.searchValue ?? '')))

defineExpose({
  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown')
      active.value++
    else if (event.key === 'Enter')
      baseProps.value?.toggleOpen(false)
  },
  onKeyUp() {},
  scrollTo(index: number) {
    active.value = index
  },
})
</script>

<template>
  <ul :data-open="baseProps?.open" :data-multiple="baseProps?.multiple">
    <li v-for="(value, index) in values" :key="value" :class="{ active: index === active }">
      {{ value }}
    </li>
  </ul>
</template>
