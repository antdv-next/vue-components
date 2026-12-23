<script setup lang="ts">
import SlotRoot from '../../src/SlotRoot'

defineProps<{ show: boolean, onRoot: (root: any, key: PropertyKey) => void, onLeave: (el: Element, done: () => void) => void }>()
</script>

<template>
  <div>
    <SlotRoot :on-root="onRoot">
      <Transition :css="false" mode="out-in" @leave="onLeave">
        <p v-if="show" />
        <b v-else />
      </Transition>
    </SlotRoot>
  </div>
</template>
