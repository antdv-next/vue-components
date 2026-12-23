<script setup lang="ts">
const props = defineProps<{
  onDragStart: (key: string, e: DragEvent) => void
  onDrop: (key: string, e: DragEvent) => void
  onDragEnd?: () => void
}>()

/** From the attribute of the tab inside, since the `node` of Vapor has no `key` */
function getTabKey(e: DragEvent) {
  return (e.currentTarget as HTMLElement).querySelector<HTMLElement>('[data-node-key]')!.dataset.nodeKey!
}

function handleDragStart(e: DragEvent) {
  const tabKey = getTabKey(e)
  props.onDragStart(tabKey, e)
  e.dataTransfer?.setData('text/plain', tabKey)
}
</script>

<template>
  <div
    draggable="true"
    @dragstart="handleDragStart"
    @dragover.prevent
    @drop="(e: DragEvent) => { onDrop(getTabKey(e), e) }"
    @dragend="() => { onDragEnd?.() }"
  >
    <slot />
  </div>
</template>
