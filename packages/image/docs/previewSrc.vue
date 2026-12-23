<script setup lang="ts">
import { ref } from 'vue'
import Image from '../src'
import images from './parts/images'
import icons from './parts/textIcons'

const open = ref(false)
const large = ref(true)
</script>

<template>
  <button type="button" @click="open = true">
    open
  </button>
  <label><input v-model="large" type="checkbox"> another image in the preview</label>
  <p>
    <Image
      :src="images[1]"
      :width="200"
      :preview="{ icons, open, src: large ? images[2] : undefined, onOpenChange: (next) => { open = next } }"
    />
  </p>
</template>
