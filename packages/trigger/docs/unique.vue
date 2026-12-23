<script setup lang="ts">
import { ref } from 'vue'
import Trigger, { UniqueProvider } from '../src'
import { motion, placements, popupStyle } from './parts/placements'
import './assets/index.less'

const names = ['one', 'two', 'three']
const placement = ref('top')
const controlled = ref('')
</script>

<template>
  <p>
    <select v-model="placement">
      <option>top</option>
      <option>bottom</option>
    </select>
    <label v-for="name in ['', ...names]" :key="name">
      <input v-model="controlled" type="radio" :value="name"> {{ name || 'not controlled' }}
    </label>
  </p>
  <UniqueProvider>
    <div style="display: flex; gap: 60px; padding: 60px">
      <Trigger
        v-for="(name, i) in names"
        :key="name"
        unique
        arrow
        action="hover"
        :popup-visible="controlled ? controlled === name : undefined"
        :popup-placement="placement"
        :builtin-placements="placements"
        :popup-style="popupStyle"
        :popup-motion="motion"
      >
        <button type="button" :class="name">
          {{ name }}
        </button>
        <template #popup>
          <div :style="{ width: `${(i + 1) * 50}px` }">
            popup of {{ name }}
          </div>
        </template>
      </Trigger>
    </div>
  </UniqueProvider>
</template>
