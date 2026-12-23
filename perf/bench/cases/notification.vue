<script setup lang="ts">
import { Notification } from '@v-c/notification'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Notification
    v-for="(on, i) in rows"
    :key="i"
    prefix-cls="vc-notification"
    title="Title"
    :description="on ? 'on' : 'off'"
    :duration="false"
    closable
  />
</template>
