<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<{ tag?: string }>()
</script>

<template>
  <component :is="tag ?? 'ol'" data-custom v-bind="$attrs">
    <slot />
  </component>
</template>
