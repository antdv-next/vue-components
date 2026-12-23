<script setup lang="ts">
import type { NotificationConfig } from '../../src'
import { computed } from 'vue'
import { useNotification, useNotificationProvider } from '../../src'

const props = defineProps<{ config: NotificationConfig, show: boolean }>()

useNotificationProvider(computed(() => ({ classNames: { list: 'from-context' } })))
const [api, ContextHolder] = useNotification(computed(() => props.config))
defineExpose(api)
</script>

<template>
  <ContextHolder v-if="show" />
</template>
