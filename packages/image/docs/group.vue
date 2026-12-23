<script setup lang="ts">
import { ref } from 'vue'
import Image, { PreviewGroup } from '../src'
import images from './parts/images'
import icons from './parts/textIcons'

const count = ref(2)
const enabled = ref(true)
</script>

<template>
  <button type="button" @click="count = count % 3 + 1">
    images: {{ count }}
  </button>
  <label><input v-model="enabled" type="checkbox"> preview</label>
  <p>
    <PreviewGroup :icons="icons" :preview="enabled">
      <Image v-for="src in images.slice(0, count)" :key="src" :src="src" :width="150" />
      <template #count="{ current, total }">
        {{ current }} of {{ total }}
      </template>
    </PreviewGroup>
  </p>
</template>
