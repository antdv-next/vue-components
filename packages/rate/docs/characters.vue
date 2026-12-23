<script setup lang="ts">
import { ref } from 'vue'
import Rate from '../src'
import Heart from './parts/Heart.vue'

const text = ref('A')
const getNumber = ({ index = 0 }: { index?: number }) => index + 1
</script>

<template>
  <p>
    <Rate class="text" :character="text" :default-value="2" />
    <input v-model="text" size="3" aria-label="character">
  </p>
  <p><Rate class="component" :character="Heart" allow-half :default-value="2.5" style="font-size: 32px" /> a component</p>
  <p><Rate class="function" :character="getNumber" :default-value="3" /> a function</p>
</template>
