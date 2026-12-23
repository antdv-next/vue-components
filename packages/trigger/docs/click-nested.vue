<script setup lang="ts">
import type { BuildInPlacements } from '../src'
import { ref } from 'vue'
import Trigger from '../src'
import './assets/index.less'

const builtinPlacements: BuildInPlacements = {
  left: {
    points: ['cr', 'cl'],
  },
  right: {
    points: ['cl', 'cr'],
  },
  top: {
    points: ['bc', 'tc'],
  },
  bottom: {
    points: ['tc', 'bc'],
  },
  topLeft: {
    points: ['bl', 'tl'],
  },
  topRight: {
    points: ['br', 'tr'],
  },
  bottomRight: {
    points: ['tr', 'br'],
  },
  bottomLeft: {
    points: ['tl', 'bl'],
  },
}

const popupBorderStyle = {
  border: '1px solid red',
  padding: `10px`,
  background: 'rgba(255, 0, 0, 0.1)',
}

const open1 = ref(false)
const open2 = ref(false)
</script>

<template>
  <div style="margin: 200px">
    <Trigger
      popup-placement="right"
      :action="['click']"
      :builtin-placements="builtinPlacements"
      :popup-visible="open1"
      fresh
      @open-change="open1 = $event"
    >
      <span>Click Me</span>
      <template #popup>
        <Trigger
          popup-placement="right"
          :action="['click']"
          :builtin-placements="builtinPlacements"
          :popup-visible="open2"
          @open-change="open2 = $event"
        >
          <div :style="popupBorderStyle">
            i am a click popup<button type="button" @click.stop.prevent>
              I am preventPop
            </button>
          </div>
          <template #popup>
            <div :style="popupBorderStyle">
              i am a click popup
            </div>
          </template>
        </Trigger>
      </template>
    </Trigger>
  </div>
</template>
