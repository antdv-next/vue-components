<script setup lang="ts">
import { shallowRef } from 'vue'

const props = defineProps<{ label: string, onSetup: () => void }>()
props.onSetup()
const count = shallowRef(0)
</script>

<template>
  <button type="button" @click="count++">
    {{ label }} {{ count }}
  </button>
</template>
