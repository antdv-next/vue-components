<script setup lang="ts">
import { shallowRef } from 'vue'
import Steps from '../src'
import { createIconRender } from './icon-render'

const items = ['One', 'Two', 'Three'].map(title => ({ title, content: `Content of ${title}` }))
const orientation = shallowRef<'horizontal' | 'vertical'>('vertical')
const status = shallowRef<'process' | 'error'>('process')
const iconRender = createIconRender()
</script>

<template>
  <button type="button" @click="orientation = orientation === 'vertical' ? 'horizontal' : 'vertical'">
    {{ orientation }}
  </button>
  <button type="button" @click="status = status === 'error' ? 'process' : 'error'">
    {{ status }}
  </button>
  <Steps style="margin-top: 16px" :current="1" :status="status" :orientation="orientation" :items="items" :icon-render="iconRender" />
</template>
