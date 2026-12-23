<script setup lang="ts">
import { shallowRef } from 'vue'

const count = shallowRef(0)
</script>

<template>
  <b @mouseover="count++">{{ count }}</b>
</template>
