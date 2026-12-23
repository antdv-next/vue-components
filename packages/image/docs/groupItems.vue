<script setup lang="ts">
import { ref } from 'vue'
import Image, { PreviewGroup } from '../src'
import images from './parts/images'
import icons from './parts/textIcons'

const open = ref(false)
const current = ref(0)
</script>

<template>
  <button type="button" @click="open = true">
    open at {{ current }}
  </button>
  <button type="button" @click="current = (current + 1) % images.length">
    next
  </button>
  <p>
    <PreviewGroup
      :icons="icons"
      :items="images"
      :preview="{ open, current, onOpenChange: (next) => { open = next }, onChange: (next) => { current = next } }"
    >
      <Image :src="images[0]" :width="150" />
    </PreviewGroup>
  </p>
</template>
