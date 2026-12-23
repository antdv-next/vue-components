<script setup lang="ts">
import { ref } from 'vue'
import Trigger from '../src'
import { placements, popupStyle } from './parts/placements'
import './assets/index.less'

const open = ref(false)
const container = ref<HTMLElement>()
const autoDestroy = ref(false)
const stretch = ref('minWidth')
</script>

<template>
  <p>
    <label><input v-model="open" type="checkbox"> open</label>
    <label><input v-model="autoDestroy" type="checkbox"> autoDestroy</label>
    <select v-model="stretch">
      <option>minWidth</option>
      <option>width</option>
      <option>height</option>
    </select>
  </p>
  <div ref="container" class="scroller" style="position: relative; height: 200px; width: 400px; overflow: auto; border: 1px solid #ccc">
    <div style="height: 600px; width: 800px; padding: 90px 120px">
      <Trigger
        force-render
        :popup-visible="open"
        popup-placement="bottomLeft"
        :builtin-placements="placements"
        :popup-style="popupStyle"
        :auto-destroy="autoDestroy"
        :stretch="stretch"
        :get-popup-container="() => container!"
        popup="Scroll the box"
      >
        <button type="button" class="target" style="width: 160px">
          target
        </button>
      </Trigger>
    </div>
  </div>
</template>
