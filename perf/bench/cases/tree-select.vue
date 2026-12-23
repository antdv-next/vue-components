<script setup lang="ts">
import TreeSelect from '@v-c/tree-select'

defineProps<{ rows: boolean[] }>()

const treeData = [
  { value: 'on', title: 'On', children: [{ value: 'dim', title: 'Dim' }] },
  { value: 'off', title: 'Off' },
]
</script>

<template>
  <TreeSelect v-for="(on, i) in rows" :key="i" :value="on ? 'on' : 'off'" :tree-data="treeData" allow-clear />
</template>
