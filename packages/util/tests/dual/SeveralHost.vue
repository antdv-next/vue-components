<script setup lang="ts">
import SlotTarget from '../../src/SlotTarget'

defineProps<{ kind: string, onRoot: (root: any) => void }>()
</script>

<template>
  <section>
    <SlotTarget :bind="{ class: 'open' }" :on-root="onRoot">
      <template v-if="kind === 'text'">
        text
      </template>
      <!-- The comment is no child -->
      <p v-else />
    </SlotTarget>
  </section>
</template>
