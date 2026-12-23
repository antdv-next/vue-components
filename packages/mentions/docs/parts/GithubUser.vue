<script setup lang="ts">
defineProps<{ login: string, avatar: string }>()
</script>

<template>
  <img :src="avatar" :alt="login">
  <span>{{ login }}</span>
</template>
