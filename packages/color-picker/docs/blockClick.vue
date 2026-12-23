<script setup lang="ts">
import { ref } from 'vue'
import { ColorBlock } from '../src'

const presets = ['#F5222D', '#FA8C16', '#52C41A', '#1677FF', '#722ED14D']
const active = ref('none')
</script>

<template>
  <div style="display: flex; gap: 8px;">
    <ColorBlock v-for="color in presets" :key="color" :color="color" prefix-cls="vc-color-picker" @click="active = color" />
    <ColorBlock color="#13A8A8" prefix-cls="vc-color-picker" />
  </div>
  <p>The last one is no button. Clicked: {{ active }}</p>
</template>
