<script setup lang="ts">
import type { UnstableContextProps } from '../src/context'
import { ref } from 'vue'
import Slider, { UnstableProvider } from '../src'

const style = {
  width: '400px',
  margin: '50px',
}

const value = ref([0, 50, 80])

function onDragStart(info: Parameters<NonNullable<UnstableContextProps['onDragStart']>>[0]) {
  const { rawValues } = info
  console.log('Start:', rawValues)
}

function onDragChange(info: Parameters<NonNullable<UnstableContextProps['onDragChange']>>[0]) {
  const { rawValues } = info
  console.log('Move:', rawValues)
}

function handleChange(nextValue: number | number[]) {
  console.error('Change:', nextValue)
}

function handleChangeComplete(nextValue: number | number[]) {
  console.log('Complete', nextValue)
}
</script>

<template>
  <div>
    <div :style="style">
      <UnstableProvider :value="{ onDragStart, onDragChange }">
        <Slider
          v-model:value="value"
          :range="{
            editable: true,
            minCount: 1,
            maxCount: 4,
          }"
          :min="0"
          :max="100"
          :styles="{
            rail: {
              background: 'linear-gradient(to right, blue, red)',
            },
            track: {
              background: 'orange',
            },
          }"
          @change="handleChange"
          @change-complete="handleChangeComplete"
        />
      </UnstableProvider>
    </div>
    <p>Here is a word that drag should not select it</p>
  </div>
</template>
