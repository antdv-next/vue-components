<script setup lang="ts">
import Item from './checkbox.floor.item.vue'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Item v-for="(on, i) in rows" :key="i" :checked="on" />
</template>
