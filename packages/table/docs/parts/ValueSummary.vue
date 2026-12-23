<script setup lang="ts">
defineProps<{ data: readonly { value?: number, value2?: number }[] }>()
</script>

<template>
  <tr>
    <th :colspan="6">
      Summary
    </th>
  </tr>
  <tr>
    <td>-</td>
    <td>-</td>
    <td>-</td>
    <td>{{ data.reduce((total, item) => total + (item.value || 0), 0) }}</td>
    <td>{{ data.reduce((total, item) => total + (item.value2 || 0), 0) }}</td>
    <td>-</td>
  </tr>
</template>
