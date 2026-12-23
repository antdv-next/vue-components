<script setup lang="ts">
import type { CSSProperties } from 'vue'
import { computed } from 'vue'

export interface DropIndicatorProps {
  dropPosition: -1 | 0 | 1
  dropLevelOffset: number
  indent: number
}

defineOptions({ name: 'DropIndicator', inheritAttrs: false })

const props = defineProps<DropIndicatorProps>()

const style = computed(() => {
  const res: CSSProperties = {
    pointerEvents: 'none',
    position: 'absolute',
    right: 0,
    backgroundColor: 'red',
    height: `${2}px`,
  }

  switch (props.dropPosition) {
    case -1:
      res.top = 0
      res.left = `${-props.dropLevelOffset * props.indent}px`
      break
    case 1:
      res.bottom = 0
      res.left = `${-props.dropLevelOffset * props.indent}px`
      break
    case 0:
    default:
      res.bottom = 0
      res.left = `${props.indent}px`
      break
  }

  return res
})
</script>

<template>
  <div :style="style" />
</template>
