<script setup lang="ts">
import SlotRoot from '../../src/SlotRoot'

/** Its own condition has the same key as the one in the slot. */
defineProps<{ first: boolean, onRoot: (root: any, key: PropertyKey) => void }>()
</script>

<template>
  <div>
    <SlotRoot :on-root="onRoot">
      <i v-if="first" />
      <slot />
    </SlotRoot>
  </div>
</template>
