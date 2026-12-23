<script setup lang="ts">
defineProps<{ tag?: string }>()
</script>

<template>
  <tr class="custom-row">
    <slot />
    <td class="extra">
      {{ tag }}
    </td>
  </tr>
</template>
