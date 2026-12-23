<script setup lang="ts">
import Tree from '@v-c/tree'
import { computed } from 'vue'

const props = defineProps<{ rows: boolean[] }>()

// One tree with a node per row, which is what a page has many of
const count = computed(() => props.rows.length)
const treeData = computed(() => Array.from({ length: count.value }, (_, key) => ({ key, title: `Node ${key}` })))
const selectedKeys = computed(() => props.rows.flatMap((on, key) => on ? [key] : []))
</script>

<template>
  <Tree :tree-data="treeData" :selected-keys="selectedKeys" multiple checkable :virtual="false" />
</template>
