<script setup lang="ts">
import { inject, onScopeDispose } from 'vue'

const props = defineProps<{ text?: string, count?: { alive: number } }>()

const unit = inject('unit', '')
if (props.count) {
  const { count } = props
  count.alive += 1
  // A title is also created to see whether it is text, and never mounted then
  onScopeDispose(() => count.alive -= 1)
}
</script>

<template>
  <em class="label">{{ text }}{{ unit }}</em>
</template>
