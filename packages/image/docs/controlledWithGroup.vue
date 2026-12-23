<script setup lang="ts">
import { ref } from 'vue'
import Image from '../src'
import jpg1 from './assets/1.jpeg'
import jpg2 from './assets/2.jpeg'
import { defaultIcons } from './assets/common'

const open = ref(false)
const current = ref(1)
</script>

<template>
  <div>
    <div>
      <button type="button" @click="open = true">
        Switch Preview
      </button>
    </div>
    <Image.PreviewGroup
      :preview="{
        icons: defaultIcons,
        open,
        onOpenChange: (value) => { open = value },
        current,
        onChange: (c) => { current = c },
      }"
    >
      <Image
        src="https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png"
        :width="200"
      />
      <Image :styles="{ root: { marginRight: '24px', width: '200px' } }" :src="jpg1" />
      <Image :styles="{ root: { marginRight: '24px', width: '200px' } }" :src="jpg2" />
    </Image.PreviewGroup>
  </div>
</template>
