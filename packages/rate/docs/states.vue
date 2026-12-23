<script setup lang="ts">
import { ref } from 'vue'
import Rate from '../src'

const disabled = ref(true)
const count = ref(8)
</script>

<template>
  <p>
    <label><input v-model="disabled" type="checkbox"> disabled</label>
    <label>count <input v-model.number="count" type="number" min="0" max="20"></label>
  </p>
  <p><Rate :default-value="3" :count="count" :disabled="disabled" aria-label="disabled" /></p>
  <p><Rate :default-value="2" :keyboard="false" aria-label="no keyboard" /> without the arrow keys</p>
</template>
