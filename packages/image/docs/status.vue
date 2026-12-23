<script setup lang="ts">
import { ref } from 'vue'
import Image from '../src'
import placeholder from './assets/placeholder.png'
import images from './parts/images'

const src = ref(images[0])
const failed = ref(0)
</script>

<template>
  <button type="button" @click="src = `${images[0]}?${Date.now()}`">
    load again
  </button>
  <button type="button" @click="src = `/missing.png?${Date.now()}`">
    fail
  </button>
  <span> failed: {{ failed }}</span>
  <p>
    <Image :src="src" :fallback="placeholder" :width="200" :height="150" @error="failed += 1">
      <template #placeholder>
        Loading
      </template>
      <template #cover>
        <u>Preview</u>
      </template>
    </Image>
  </p>
</template>
