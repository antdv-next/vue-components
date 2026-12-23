<script setup lang="ts">
import { Panel } from '@v-c/collapse'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Panel v-for="(on, i) in rows" :key="i" prefix-cls="vc-collapse" header="Title" :is-active="on" force-render children="Content" />
</template>
