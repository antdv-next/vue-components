<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'

const props = defineProps<{ text?: string, onMount?: () => void, onUnmount?: () => void }>()
onMounted(() => props.onMount?.())
onBeforeUnmount(() => props.onUnmount?.())
</script>

<template>
  <em class="probe">{{ text }}<slot /></em>
</template>
