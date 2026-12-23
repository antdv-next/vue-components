<script setup lang="ts">
import { ref } from 'vue'
import Image from '../src'
import images from './parts/images'
import icons from './parts/textIcons'

const width = ref(200)
const movable = ref(true)
const log = ref('')
</script>

<template>
  <label><input v-model.number="width" type="range" min="100" max="400"> width: {{ width }}</label>
  <label><input v-model="movable" type="checkbox"> movable</label>
  <p>{{ log }}</p>
  <Image
    :src="images[0]"
    alt="a photo"
    :width="width"
    :preview="{
      icons,
      movable,
      cover: 'Click to preview',
      onTransform: ({ action }) => { log = action },
      onOpenChange: (open) => { log = open ? 'open' : 'close' },
    }"
  />
</template>
