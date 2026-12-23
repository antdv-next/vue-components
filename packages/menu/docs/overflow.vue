<script setup lang="ts">
import { computed, ref } from 'vue'
import Menu from '../src'

const width = ref(420)
const count = ref(8)
const items = computed(() => Array.from({ length: count.value }, (_, i) => ({
  key: `${i}`,
  label: `Entry ${i}`,
  children: i % 3 === 2 ? [{ key: `${i}-1`, label: `Child of ${i}` }, { key: `${i}-2`, label: 'Another' }] : undefined,
})))
</script>

<template>
  <p>
    <label>width <input v-model.number="width" type="range" min="80" max="900"></label>
    <button @click="count++">
      Add
    </button>
    <button @click="count--">
      Remove
    </button>
  </p>
  <div :style="{ width: `${width}px` }">
    <Menu mode="horizontal" :items="items" overflowed-indicator="More" />
  </div>
</template>
