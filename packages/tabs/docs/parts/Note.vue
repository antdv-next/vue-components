<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ text: string }>()

const value = ref('')
</script>

<template>
  <label class="note">{{ text }} <input v-model="value"></label>
</template>
