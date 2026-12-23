<script setup lang="ts">
import { computed } from 'vue'
import useRenderNode from '../../src/hooks/useRenderNode'
import SlotRoot from '../../src/SlotRoot'

const props = defineProps<{ node: any, onRoot: (root: any, key: PropertyKey, exposed?: any) => void }>()
const renderNode = useRenderNode()
/** Not only called while rendering: Vue asks a computed first whether it has changed */
const content = computed(() => renderNode(() => props.node()))
</script>

<template>
  <div>
    <SlotRoot :on-root="onRoot">
      <component :is="content" />
    </SlotRoot>
  </div>
</template>
