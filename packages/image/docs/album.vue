<script setup lang="ts">
import Image from '../src'
import jpg1 from './assets/1.jpeg'
import jpg2 from './assets/2.jpeg'
import jpg3 from './assets/3.jpeg'
import { defaultIcons } from './assets/common'
</script>

<template>
  <div>
    <Image.PreviewGroup :icons="defaultIcons" :items="[jpg1, jpg2, jpg3]">
      <Image :src="jpg1" />
    </Image.PreviewGroup>
  </div>
</template>
