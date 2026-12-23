<script setup lang="ts">
import { shallowRef } from 'vue'
import Steps from '../src'
import { createIconRender } from './icon-render'

const description = 'This is a description.'
const items = [
  { title: 'Finished', description },
  { title: 'In progress', subTitle: 'Left 00:00:07', description },
  { title: 'Waiting', description },
  { title: 'Disabled', description, disabled: true },
]
const current = shallowRef(1)
const iconRender = createIconRender()
const onChange = (next: number) => current.value = next
</script>

<template>
  <p>Click a step, or focus one and press Enter. Current: <span class="current">{{ current }}</span></p>
  <Steps :current="current" :items="items" :icon-render="iconRender" @change="onChange" />
</template>
