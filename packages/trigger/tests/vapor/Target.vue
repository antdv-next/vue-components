<script setup lang="ts">
import { shallowRef } from 'vue'

const inner = shallowRef<HTMLElement>()
defineExpose({ nativeElement: inner })
</script>

<template>
  <span class="root"><i ref="inner" class="inner" /></span>
</template>
