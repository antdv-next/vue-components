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

const mobileConfig = {
  mask: true,
  motion: { name: 'vc-trigger-popup-zoom' },
  maskMotion: { name: 'vc-trigger-popup-fade' },
}

const open = ref(false)
</script>

<template>
  <div style="margin: 200px">
    <Trigger
      :popup-visible="open"
      popup-placement="top"
      :action="['click']"
      :builtin-placements="builtinPlacements"
      :popup-style="{
        background: '#FFF',
        boxShadow: '0 0 3px red',
        padding: '12px',
      }"
      :mobile="mobileConfig"
      @open-change="open = $event"
    >
      <span>Click Me</span>
      <template #popup>
        <div>
          <h2 style="margin: 0">
            Hello World
          </h2>
        </div>
      </template>
    </Trigger>
  </div>
</template>
