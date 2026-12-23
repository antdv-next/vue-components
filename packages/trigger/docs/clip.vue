<script setup lang="ts">
import type { BuildInPlacements } from '../src'
import { ref } from 'vue'
import Trigger from '../src'
import './assets/index.less'

const builtinPlacements: BuildInPlacements = {
  top: {
    points: ['bc', 'tc'],
    overflow: {
      adjustX: true,
      adjustY: true,
    },
    offset: [0, 0],
  },
  bottom: {
    points: ['tc', 'bc'],
    overflow: {
      adjustX: true,
      adjustY: true,
    },
    offset: [0, 0],
  },
}

const popupPlacement = 'top'

const scale = ref('1')

const getPopupContainer = (node: HTMLElement) => node?.parentNode as HTMLElement
</script>

<template>
  <div>
    <div style="position: fixed; top: 0; right: 0">
      <input v-model.lazy="scale" type="number">
    </div>

    <div
      :style="{
        height: '500px',
        width: '500px',
        boxSizing: 'border-box',
        background: 'rgba(255,0,0,0.1)',
        border: '50px solid rgba(0,0,255,0.1)',
        overflow: 'clip',
        overflowClipMargin: '50px',
        position: 'relative',
      }"
    >
      <Trigger
        arrow
        action="click"
        popup-visible
        :get-popup-container="getPopupContainer"
        :popup-style="{ boxShadow: '0 0 5px red' }"
        :popup-placement="popupPlacement"
        :builtin-placements="builtinPlacements"
        stretch="minWidth"
      >
        <span
          :style="{
            background: 'green',
            color: '#FFF',
            opacity: 0.9,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100px',
            height: '100px',
            position: 'absolute',
            left: 0,
            top: '80px',
          }"
        >
          Target
        </span>
        <template #popup>
          <div
            :style="{
              background: 'yellow',
              border: '1px solid blue',
              width: '100px',
              height: '100px',
              opacity: 0.9,
              boxSizing: 'border-box',
            }"
          >
            Popup
          </div>
        </template>
      </Trigger>
    </div>
  </div>
</template>
