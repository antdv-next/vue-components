<script setup lang="ts">
import ResizableBasic from './parts/ResizableBasic.vue'
import ResizableControlled from './parts/ResizableControlled.vue'
import ResizableFixed from './parts/ResizableFixed.vue'
import ResizableRtl from './parts/ResizableRtl.vue'
import ResizableVirtual from './parts/ResizableVirtual.vue'
</script>

<template>
  <div>
    <h2>Resizable columns</h2>
    <ResizableBasic />
    <ResizableControlled />
    <ResizableFixed />
    <ResizableRtl />
    <ResizableVirtual />
  </div>
</template>
