<script setup lang="ts">
defineProps<{ inside?: boolean }>()
</script>

<template>
  <div v-if="inside" class="around">
    <Transition name="fade" :duration="30">
      <slot />
    </Transition>
  </div>
  <Transition v-else name="fade" :duration="30">
    <slot />
  </Transition>
</template>
