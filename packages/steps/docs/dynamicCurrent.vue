<script setup lang="ts">
import { shallowRef } from 'vue'
import Steps from '../src'
import { createIconRender } from './icon-render'

const items = shallowRef([{ title: 'Step 1' }, { title: 'Step 2' }])
const current = shallowRef(0)
const iconRender = createIconRender()
const add = () => items.value = [...items.value, { title: `Step ${items.value.length + 1}` }]
const next = () => current.value = (current.value + 1) % items.value.length
</script>

<template>
  <button type="button" @click="add">
    add
  </button>
  <button type="button" @click="next">
    next
  </button>
  <Steps style="margin-top: 16px" :current="current" :items="items" :icon-render="iconRender" />
</template>
