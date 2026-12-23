<script setup lang="ts">
import type { NotificationProgressProps } from './interface'

defineOptions({ name: 'NotificationProgress', inheritAttrs: false })

defineProps<NotificationProgressProps>()
</script>

<template>
  <progress :class="className" max="100" :value="percent" :style="style" />
</template>
