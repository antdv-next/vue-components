<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { RenderProps } from '../src/interface'
import Slider from '@v-c/slider'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import HandleWithText from './parts/HandleWithText.vue'

const style: CSSProperties = {
  width: '400px',
  margin: '50px',
}

function activeHandleRender(info: RenderProps) {
  return createNode(HandleWithText, undefined, { default: () => info.node })
}
const state = ref([0, 50, 80])
</script>

<template>
  <div>
    <div :style="style">
      <Slider
        v-model:value="state"
        range
        :min="0"
        :max="100"
        :styles="{
          tracks: {
            background: `linear-gradient(to right, blue, red)`,
          },
          track: {
            background: 'transparent',
          },
        }"
        :active-handle-render="activeHandleRender"
        @change="(nextValue) => {
          console.log('>>>', nextValue)
        }"
      />
    </div>
  </div>
</template>

<style scoped>

</style>
