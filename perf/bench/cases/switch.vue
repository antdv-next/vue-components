<script setup lang="ts">
import Switch from '@v-c/switch'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Switch v-for="(on, i) in rows" :key="i" :checked="on" checked-children="on" un-checked-children="off" />
</template>
