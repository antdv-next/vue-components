<script setup lang="ts">
import { ref } from 'vue'
import MutateObserver from '../src'
import Child from './Child.vue'

defineProps<{
  kind: 'p' | 'b' | 'component' | 'none'
  title?: string
  tag?: string
  options?: MutationObserverInit
  onMutate?: (mutations: MutationRecord[], observer: MutationObserver) => void
}>()

const child = ref()
defineExpose({ child })
</script>

<template>
  <MutateObserver :options="options" :on-mutate="onMutate">
    <p v-if="kind === 'p'" ref="child" :title="title" :class="title">
      <i :class="title" />
    </p>
    <b v-else-if="kind === 'b'" :class="title" />
    <Child v-else-if="kind === 'component'" :class="title" :tag="tag ?? 'u'" />
  </MutateObserver>
</template>
