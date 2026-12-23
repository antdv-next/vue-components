<script setup lang="ts">
const props = defineProps<{ getContainer: () => HTMLElement | null }>()

const container = props.getContainer() || document.body
</script>

<template>
  <Teleport :to="container">
    <div>
      I am outer content<button type="button" @mousedown.stop>
        Stop Pop
      </button>
    </div>
  </Teleport>
</template>
