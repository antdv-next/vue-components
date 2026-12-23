<script setup lang="ts">
import SlotTarget from '../../src/SlotTarget'
import Forward from './Forward.vue'

defineProps<{ kind: string, inner: Record<string, any>, outer: Record<string, any> }>()
</script>

<template>
  <section>
    <Forward :bind="outer">
      <SlotTarget v-if="kind === 'direct'" :bind="inner">
        <button class="own" />
      </SlotTarget>
      <Forward v-else :bind="inner">
        <button class="own" />
      </Forward>
    </Forward>
  </section>
</template>
