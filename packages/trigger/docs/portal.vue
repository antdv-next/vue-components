<script setup lang="ts">
import type { BuildInPlacements } from '../src'
import { onMounted, ref } from 'vue'
import Trigger from '../src'
import PortalPopup from './parts/PortalPopup.vue'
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
  background: 'rgba(255, 0, 0, 0.1)',
}

const buttonRef = ref<HTMLButtonElement | null>(null)

onMounted(() => {
  const button = buttonRef.value
  if (button) {
    button.addEventListener('mousedown', (event) => {
      console.log('button natives down')
      event.stopPropagation()
      event.preventDefault()
    })
  }
})

function onOpenChange(visible: boolean) {
  console.log('visible change:', visible)
}

function onMousedown(event: MouseEvent) {
  console.log('button down')
  event.stopPropagation()
  event.preventDefault()
}
</script>

<template>
  <div style="padding: 100px; display: flex; flex-direction: column; align-items: flex-start; gap: 100px">
    <Trigger
      popup-placement="right"
      :action="['click']"
      :builtin-placements="builtinPlacements"
      @open-change="onOpenChange"
    >
      <button>Click Me</button>
      <template #popup>
        <div :style="popupBorderStyle">
          i am a click popup
          <PortalPopup />
        </div>
      </template>
    </Trigger>

    <button @mousedown="onMousedown">
      Stop Pop &amp; Prevent Default
    </button>
    <button ref="buttonRef">
      Native Stop Pop &amp; Prevent Default
    </button>
  </div>
</template>
