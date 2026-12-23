<script setup lang="ts">
/** The default content of a dot, where a function of the user got none of its own. */
defineOptions({ name: 'DotButton' })

defineProps<{ index: number }>()
</script>

<template>
  <button>{{ index + 1 }}</button>
</template>
