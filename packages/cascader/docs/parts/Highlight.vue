<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ search: string, labels: string[] }>()

const parts = computed(() => props.labels.map((label) => {
  const start = label.toLowerCase().indexOf(props.search.toLowerCase())
  return start < 0
    ? [label, '', '']
    : [label.slice(0, start), label.slice(start, start + props.search.length), label.slice(start + props.search.length)]
}))
</script>

<template>
  <span v-for="([before, match, after], i) in parts" :key="i">
    {{ i ? ' > ' : '' }}{{ before }}<b>{{ match }}</b>{{ after }}
  </span>
</template>
