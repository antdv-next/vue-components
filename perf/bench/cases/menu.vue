<script setup lang="ts">
import Menu from '@v-c/menu'
import { computed } from 'vue'

const props = defineProps<{ rows: boolean[] }>()

// One menu with an item per row, which is what a page has many of
const count = computed(() => props.rows.length)
const items = computed(() => Array.from({ length: count.value }, (_, i) => ({ key: `${i}`, label: `Item ${i}` })))
const selectedKeys = computed(() => props.rows.flatMap((on, i) => on ? [`${i}`] : []))
</script>

<template>
  <Menu mode="inline" :items="items" :selected-keys="selectedKeys" multiple />
</template>
