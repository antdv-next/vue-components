<script setup lang="ts">
import Table from '../../src'

defineProps<{ shown: boolean, scroll?: Record<string, any> }>()
</script>

<template>
  <Table v-show="shown" class="mine" :columns="[{ title: 'A', dataIndex: 'a', key: 'a' }]" :data="[{ key: 1, a: 1 }]" :scroll="scroll" />
</template>

<style scoped>
.mine {
  color: red;
}
</style>
