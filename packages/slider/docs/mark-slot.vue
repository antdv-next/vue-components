<script setup lang="ts">
import { ref } from 'vue'
import Slider from '../src'

const value = ref(26)
const slot = ref(true)
const marks = {
  0: '0°C',
  26: '26°C',
  50: '50°C',
  100: { style: { color: 'red' }, label: '100°C' },
}
</script>

<template>
  <div style="width: 400px; margin: 20px;">
    <label><input v-model="slot" type="checkbox"> mark slot</label>
    <Slider :value="value" :marks="marks" :step="null" @change="value = $event as number">
      <template v-if="slot" #mark="{ point, label }">
        <strong v-if="point === value">{{ label }}</strong>
        <template v-else>
          {{ label }}
        </template>
      </template>
    </Slider>
    <p style="margin-top: 30px;">
      Dots
    </p>
    <Slider :default-value="40" :marks="marks" dots :step="10" :active-dot-style="{ borderColor: 'orange' }" />
  </div>
</template>
