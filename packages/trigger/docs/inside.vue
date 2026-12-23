<script setup lang="ts">
import { onMounted, ref } from 'vue'
import Trigger from '../src'
import { builtinPlacements } from './parts/insidePlacements'
import './assets/index.less'

const popupPlacement = 'bottomLeft'

const popupHeight = ref(60)
const containerRef = ref<HTMLDivElement | null>(null)

onMounted(() => {
  if (containerRef.value) {
    containerRef.value.scrollLeft = window.innerWidth
    containerRef.value.scrollTop = window.innerHeight
  }
})
</script>

<template>
  <div style="position: fixed; top: 0; left: 0">
    <button @click="popupHeight = popupHeight === 60 ? 200 : 60">
      Popup Height:{{ popupHeight }}
    </button>
  </div>
  <div
    ref="containerRef"
    style="position: absolute; inset: 64px; overflow: auto; border: 1px solid red"
  >
    <div
      :style="{
        width: '300vw',
        height: '300vh',
        background: 'rgba(0, 0, 255, 0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }"
    >
      <Trigger
        arrow
        popup-visible
        :get-popup-container="() => containerRef!"
        :popup-placement="popupPlacement"
        :builtin-placements="builtinPlacements"
      >
        <span
          :style="{
            display: 'inline-block',
            background: 'green',
            color: '#FFF',
            paddingBlock: '30px',
            paddingInline: '70px',
            opacity: 0.9,
            transform: 'scale(0.6)',
          }"
        >
          Target
        </span>
        <template #popup>
          <div
            :style="{
              background: 'yellow',
              border: '1px solid blue',
              width: '200px',
              height: `${popupHeight}px`,
              opacity: 0.9,
            }"
          >
            Popup
          </div>
        </template>
      </Trigger>
    </div>
  </div>
</template>
