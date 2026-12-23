<script setup lang="ts">
import type { CollapseProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import Collapse from '../src'
import motion from './parts/motion'

const inner: CollapseProps['items'] = [
  { label: 'Inner 1', children: 'Inner content\n'.repeat(5) },
  { label: 'Inner 2', children: 'Inner content' },
]
const items: CollapseProps['items'] = [
  { label: 'Outer', children: () => createNode(Collapse, () => ({ items: inner, openMotion: motion })) },
]
</script>

<template>
  <Collapse :items="items" :open-motion="motion" default-active-key="0" />
</template>
