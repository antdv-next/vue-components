<script setup lang="ts">
function onMousedown(event: MouseEvent) {
  console.log('Portal Down', event)
  event.stopPropagation()
  event.preventDefault()
}
</script>

<template>
  <Teleport to="body">
    <div
      style="border: 1px solid red; padding: 10px; background: rgba(255, 0, 0, 0.1)"
      @mousedown="onMousedown"
    >
      i am a portal element
    </div>
  </Teleport>
</template>
