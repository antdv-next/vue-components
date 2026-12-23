<script setup lang="ts">
import type { BuildInPlacements } from '@v-c/trigger'
import MyCascader from './parts/MyCascader.vue'
import './assets/index.less'

const placements: BuildInPlacements = {
  bottomLeft: {
    points: ['tl', 'bl'],
    offset: [0, 4],
    overflow: {
      adjustY: 1,
    },
  },
  topLeft: {
    points: ['bl', 'tl'],
    offset: [0, -4],
    overflow: {
      adjustY: 1,
    },
  },
  bottomRight: {
    points: ['tr', 'br'],
    offset: [0, 4],
    overflow: {
      adjustY: 1,
    },
  },
  topRight: {
    points: ['br', 'tr'],
    offset: [0, -4],
    overflow: {
      adjustY: 1,
    },
  },
}
</script>

<template>
  <div>
    <MyCascader />
    <br>
    <br>
    <MyCascader :builtin-placements="placements" />
  </div>
</template>
