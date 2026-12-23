<script setup lang="ts">
import Steps from '../src'
import { createIconRender } from './icon-render'
import ErrorIcon from './parts/ErrorIcon.vue'
import FinishIcon from './parts/FinishIcon.vue'

const description = 'This is a description'

const items = [
  { title: 'Finished', description },
  { title: 'In Process', description },
  { title: 'Waiting', description },
]

const icons = {
  finish: FinishIcon,
  error: ErrorIcon,
}

const iconRender = createIconRender({ icons })
</script>

<template>
  <Steps
    :current="1"
    status="error"
    :icon-render="iconRender"
    :items="items"
  />
</template>
