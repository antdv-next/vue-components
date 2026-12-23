<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{
  index?: number
  moveRow?: (from: number, to: number) => void
}>()

const hoverPosition = ref<'upward' | 'downward' | null>(null)
const hoverClass = computed(() =>
  hoverPosition.value === 'upward'
    ? 'drag-over-upward'
    : hoverPosition.value === 'downward'
      ? 'drag-over-downward'
      : '')

function onDragStart(event: DragEvent) {
  const { index } = props
  if (index === undefined) {
    return
  }
  event.dataTransfer?.setData('text/plain', String(index))
  event.dataTransfer?.setData('text/table-row', String(index))
  event.dataTransfer?.setDragImage((event.currentTarget as HTMLElement) ?? new Image(), 0, 0)
}

function onDragOver(event: DragEvent) {
  event.preventDefault()
  const target = event.currentTarget as HTMLElement | null
  if (!target) {
    return
  }
  const rect = target.getBoundingClientRect()
  const midY = rect.top + rect.height / 2
  hoverPosition.value = event.clientY < midY ? 'upward' : 'downward'
}

function onDragLeave() {
  hoverPosition.value = null
}

function onDrop(event: DragEvent) {
  event.preventDefault()
  const { index: dropIndex, moveRow } = props
  const dragIndexText = event.dataTransfer?.getData('text/table-row')
  const dragIndex = dragIndexText ? Number(dragIndexText) : Number.NaN
  hoverPosition.value = null
  if (!Number.isNaN(dragIndex) && dropIndex !== undefined && moveRow) {
    moveRow(dragIndex, dropIndex)
  }
}
</script>

<template>
  <tr
    :class="hoverClass"
    draggable="true"
    @dragstart="onDragStart"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @drop="onDrop"
  >
    <slot />
  </tr>
</template>
