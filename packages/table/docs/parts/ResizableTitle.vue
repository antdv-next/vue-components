<script setup lang="ts">
const props = defineProps<{
  width?: number
  onResize?: (width: number) => void
}>()

let startX = 0
let startWidth = 0

function onMouseDown(event: MouseEvent) {
  const target = event.currentTarget as HTMLElement | null
  const cell = target?.parentElement as HTMLElement | null
  if (!cell || !props.onResize) {
    return
  }
  event.preventDefault()
  startX = event.clientX
  startWidth = cell.getBoundingClientRect().width

  const onMove = (moveEvent: MouseEvent) => {
    const nextWidth = Math.max(50, startWidth + moveEvent.clientX - startX)
    props.onResize?.(nextWidth)
  }

  const onUp = () => {
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onUp)
  }

  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onUp)
}
</script>

<template>
  <th v-if="!width">
    <slot />
  </th>
  <th v-else :style="{ position: 'relative', width: `${width}px` }">
    <slot />
    <div class="table-resize-handle" @mousedown="onMouseDown" />
  </th>
</template>
