<script setup lang="ts">
import SlotRoot from '../../src/SlotRoot'

defineProps<{ first: boolean, last: boolean, onRoot: (root: any, key: PropertyKey) => void }>()
</script>

<template>
  <div>
    <SlotRoot :on-root="onRoot">
      <i v-if="first" />
      <b />
      <u v-if="last" />
    </SlotRoot>
  </div>
</template>
