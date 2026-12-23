<script setup lang="ts">
import { shallowRef } from 'vue'

defineOptions({ name: 'Transform', inheritAttrs: false })

defineProps<{
  x: number
  y: number
}>()

const transformDomRef = shallowRef<HTMLDivElement>()

defineExpose({
  transformDomRef,
})
</script>

<template>
  <div
    ref="transformDomRef"
    :style="{
      position: 'absolute',
      left: `${x}%`,
      top: `${y}%`,
      zIndex: 1,
      transform: 'translate(-50%, -50%)',
    }"
  >
    <slot />
  </div>
</template>
