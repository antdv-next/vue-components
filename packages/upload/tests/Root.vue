<script setup lang="ts">
defineOptions({ inheritAttrs: false })
</script>

<template>
  <section data-custom v-bind="$attrs">
    <slot />
  </section>
</template>
