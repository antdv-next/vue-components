<script setup lang="ts">
import type { BuildInPlacements } from '../src'
import { ref } from 'vue'
import Trigger from '../src'
import OuterContent from './parts/OuterContent.vue'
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
  padding: '10px',
}

const containerRef = ref<HTMLElement | null>(null)
const outerDivRef = ref<HTMLDivElement | null>(null)
</script>

<template>
  <div style="margin: 200px">
    <div>
      <Trigger
        popup-placement="left"
        :action="['click']"
        :builtin-placements="builtinPlacements"
      >
        <span>
          <Trigger
            popup-placement="bottom"
            :action="['hover']"
            :builtin-placements="builtinPlacements"
          >
            <span style="margin: 20px">trigger</span>
            <template #popup>
              <div :style="popupBorderStyle">i am a hover popup</div>
            </template>
          </Trigger>
        </span>
        <template #popup>
          <div :style="popupBorderStyle">
            i am a click popup
            <OuterContent :get-container="() => outerDivRef" />
          </div>
        </template>
      </Trigger>
    </div>
    <div style="margin: 50px">
      <Trigger
        popup-placement="right"
        :action="['hover']"
        :builtin-placements="builtinPlacements"
      >
        <span style="margin: 20px">trigger</span>
        <template #popup>
          <div :style="popupBorderStyle">
            <div ref="containerRef" />
            <Trigger
              popup-placement="bottom"
              :action="['click']"
              :builtin-placements="builtinPlacements"
              :get-popup-container="() => containerRef!"
            >
              <span style="margin: 20px">clickToShowInnerTrigger</span>
              <template #popup>
                <div :style="popupBorderStyle">
                  I am inner Trigger Popup
                </div>
              </template>
            </Trigger>
          </div>
        </template>
      </Trigger>
    </div>

    <div
      ref="outerDivRef"
      style="position: fixed; right: 0; bottom: 0; width: 200px; height: 200px; background: red"
    />
  </div>
</template>
