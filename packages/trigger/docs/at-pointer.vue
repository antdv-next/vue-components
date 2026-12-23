<script setup lang="ts">
import { ref } from 'vue'
import Trigger from '../src'
import { motion, popupStyle } from './parts/placements'
import './assets/index.less'

const picked = ref('')
const align = { points: ['tl', 'tl'], overflow: { adjustX: true, adjustY: true } }
</script>

<template>
  <Trigger action="contextMenu" align-point :popup-align="align" :popup-style="popupStyle" :popup-motion="motion">
    <div class="area" style="height: 200px; background: #eee">
      Right click here. {{ picked }}
    </div>
    <template #popup>
      <button v-for="item in ['Copy', 'Paste']" :key="item" type="button" @click="picked = item">
        {{ item }}
      </button>
    </template>
  </Trigger>
</template>
