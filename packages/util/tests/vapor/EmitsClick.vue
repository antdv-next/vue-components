<script setup lang="ts">
/** A click on its root is not one of its own. */
defineEmits<{ 'click': [], 'update:value': [value: number] }>()
</script>

<template>
  <div class="root">
    <button class="emit" @click.stop="$emit('click')" />
    <button class="update" @click.stop="$emit('update:value', 2)" />
  </div>
</template>
