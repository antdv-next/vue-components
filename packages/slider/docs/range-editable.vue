<script setup lang="ts">
import { ref } from 'vue'
import Slider from '../src'

const editable = ref([10, 50, 90])
const track = ref([20, 50])
</script>

<template>
  <div style="width: 400px; margin: 20px;">
    <p>Editable: click to add, Delete or drag out to remove</p>
    <Slider
      :range="{ editable: true, minCount: 1, maxCount: 5 }"
      :value="editable"
      @change="editable = $event as number[]"
    />
    <p>{{ editable.join(', ') }}</p>

    <p>Draggable track, a distance of at least 10</p>
    <Slider
      :range="{ draggableTrack: true }"
      :pushable="10"
      :value="track"
      :class-names="{ tracks: 'demo-tracks' }"
      :styles="{ tracks: { background: '#f5222d', height: '4px' } }"
      @change="track = $event as number[]"
    />
    <p>{{ track.join(', ') }}</p>
  </div>
</template>
