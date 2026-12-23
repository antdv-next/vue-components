<script setup lang="ts">
import { ref } from 'vue'

const x = ref(0)
const y = ref(0)

function onPointerDown(e: PointerEvent) {
  const start = { x: e.clientX - x.value, y: e.clientY - y.value }
  const onMove = (event: PointerEvent) => {
    x.value = event.clientX - start.x
    y.value = event.clientY - start.y
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', () => window.removeEventListener('pointermove', onMove), { once: true })
}
</script>

<template>
  <div class="drag-box" :style="{ padding: '12px', background: '#1677ff', transform: `translate(${x}px, ${y}px)` }" @pointerdown.self="onPointerDown">
    <slot />
  </div>
</template>
