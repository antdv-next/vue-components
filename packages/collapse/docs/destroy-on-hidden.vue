<script setup lang="ts">
import type { CollapseProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import Collapse from '../src'
import Counter from './parts/Counter.vue'
import motion from './parts/motion'

const items: CollapseProps['items'] = [
  { label: 'Starts from 0 again', children: () => createNode(Counter, () => ({ label: 'Destroyed' })) },
  { label: 'Keeps its count', destroyOnHidden: false, children: () => createNode(Counter, () => ({ label: 'Kept' })) },
]
</script>

<template>
  <Collapse :items="items" destroy-on-hidden :open-motion="motion" />
</template>
