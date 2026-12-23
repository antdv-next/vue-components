<script setup lang="ts">
import Trigger from '../src'
import { builtinPlacements } from './parts/insidePlacements'
import './assets/index.less'

const getPopupContainer = (element: HTMLElement) => element?.parentElement as HTMLElement
</script>

<template>
  <div style="background: rgba(0, 0, 255, 0.1); margin: 64px; height: 200px; overflow: auto; position: static">
    <Trigger
      arrow
      :popup-style="{ boxShadow: '0 0 5px red' }"
      popup-visible
      :builtin-placements="builtinPlacements"
      popup-placement="top"
      stretch="minWidth"
      :get-popup-container="getPopupContainer"
    >
      <span
        :style="{
          background: 'green',
          color: '#FFF',
          paddingBlock: '30px',
          paddingInline: '70px',
          opacity: 0.9,
          transform: 'scale(0.6)',
          display: 'inline-block',
        }"
      >
        Target
      </span>
      <template #popup>
        <div style="background: yellow; border: 1px solid blue; width: 200px; height: 60px; opacity: 0.9">
          Popup
        </div>
      </template>
    </Trigger>
    <h1 v-for="(_, index) in 20" :key="index" style="width: 200vw">
      Placeholder Line {{ index }}
    </h1>
  </div>
</template>
