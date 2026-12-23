<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import Collapse from '../src'
import Arrow from './parts/Arrow.vue'
import motion from './parts/motion'

const text = 'A dog is a type of domesticated animal. '.repeat(12)
const items = ['One', 'Two', 'Three'].map(label => ({ label, children: text }))

// Read inside of the getter, so that Vapor turns the arrow instead of making another one
const expandIcon = (panel: any) => createNode(Arrow, () => ({ open: !!panel.isActive }))
</script>

<template>
  <Collapse :items="items" :expand-icon="expandIcon" :open-motion="motion" default-active-key="0" />
</template>
