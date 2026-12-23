<script setup lang="ts">
import Slider from '../src'

const marks = { 0: '0', 50: '50', 100: '100' }
</script>

<template>
  <div style="display: flex; gap: 80px; height: 240px; margin: 20px;">
    <Slider vertical :default-value="30" />
    <Slider vertical reverse :default-value="30" :marks="marks" />
    <Slider vertical range :default-value="[20, 60]" :marks="marks" />
  </div>
</template>
