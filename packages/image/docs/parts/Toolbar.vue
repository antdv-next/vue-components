<script setup lang="ts">
import type { Actions } from '../../src/interface'

defineProps<{ actions: Actions }>()
</script>

<template>
  <div
    :style="{
      position: 'fixed',
      display: 'flex',
      bottom: '100px',
      width: '100%',
      gap: '10px',
      justifyContent: 'center',
    }"
  >
    <button type="button" @click="actions.onFlipY">
      flipY
    </button>
    <button type="button" @click="actions.onFlipX">
      flipX
    </button>
    <button type="button" @click="actions.onRotateLeft">
      rotateLeft
    </button>
    <button type="button" @click="actions.onRotateRight">
      rotateRight
    </button>
    <button type="button" @click="actions.onZoomIn">
      zoomIn
    </button>
    <button type="button" @click="actions.onZoomOut">
      zoomOut
    </button>
    <button type="button" @click="actions.onReset()">
      reset
    </button>
    <button type="button" @click="actions.onClose">
      close
    </button>
  </div>
</template>
