<script setup lang="ts">
import type { CoverConfig } from '../src'
import { ref } from 'vue'
import Image from '../src'
import { defaultIcons } from './assets/common'

const placement = ref<CoverConfig['placement']>('center')

function onClick() {
  console.log('click')
}

function onOpenChange(open: boolean) {
  console.log('open', open)
}
</script>

<template>
  <div>
    <div>
      <label for="placement">
        <span>placement:</span>
      </label>
      <select id="placement" v-model="placement">
        <option value="top">
          top
        </option>
        <option value="bottom">
          bottom
        </option>
        <option value="center">
          center
        </option>
      </select>
    </div>

    <br>

    <Image
      src="https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png"
      :width="200"
      :preview="{
        icons: defaultIcons,
        onOpenChange,
        zIndex: 9999,
        cover: {
          coverNode: 'Click to Preview',
          placement,
        },
      }"
      @click="onClick"
    />
  </div>
</template>
