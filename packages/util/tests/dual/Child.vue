<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef } from 'vue'

/** Replaces its own root, keeps a count, and reports its lifecycle. */
const props = defineProps<{ tag?: string, label?: string, onLife?: (change: number) => void }>()

const count = shallowRef(0)
onMounted(() => props.onLife?.(1))
onBeforeUnmount(() => props.onLife?.(-1))
defineExpose({ hello: shallowRef('child') })
</script>

<template>
  <em v-if="tag !== 'strong'" class="child" @click="count++">{{ label }}{{ count }}</em>
  <strong v-else class="child">{{ label }}</strong>
</template>
