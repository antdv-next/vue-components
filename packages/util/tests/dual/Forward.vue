<script setup lang="ts">
import SlotTarget from '../../src/SlotTarget'

/** Like Trigger: takes a slot, and hands on what an outer one adds. */
defineOptions({ inheritAttrs: false })
const props = defineProps<{ bind?: Record<string, any>, onRoot?: (root: any, key: PropertyKey, exposed?: any) => void }>()
</script>

<template>
  <SlotTarget v-bind="$attrs" :bind="props.bind" :on-root="onRoot">
    <slot />
  </SlotTarget>
</template>
