<script setup lang="ts">
import { ref } from 'vue'
import Image from '../src'
import { defaultIcons } from './assets/common'

const open = ref(false)
</script>

<template>
  <div>
    <div>
      <button type="button" @click="open = true">
        Switch Preview
      </button>
    </div>
    <Image
      src="https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png"
      :width="200"
      :preview="{
        icons: defaultIcons,
        open,
        onOpenChange: (value) => { open = value },
      }"
    />
  </div>
</template>
