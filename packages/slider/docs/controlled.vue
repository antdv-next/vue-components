<script setup lang="ts">
import { ref } from 'vue'
import Slider from '../src'

const value = ref(30)
const disabled = ref(false)
const reverse = ref(false)
const changes = ref(0)
const slider = ref()
</script>

<template>
  <div style="width: 400px; margin: 20px;">
    <label><input v-model="disabled" type="checkbox"> disabled</label>
    <label><input v-model="reverse" type="checkbox"> reverse</label>
    <button type="button" @click="slider.focus()">
      focus
    </button>
    <button type="button" @click="value = 80">
      80
    </button>
    <Slider
      ref="slider"
      :value="value"
      :disabled="disabled"
      :reverse="reverse"
      @change="value = $event as number"
      @change-complete="changes++"
    />
    <p>value: {{ value }}, completed: {{ changes }}</p>
  </div>
</template>
