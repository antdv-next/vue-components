<script setup lang="ts">
import type { SlickRef } from '../src'
import { shallowRef } from 'vue'
import Slider from '../src'
import Counter from './Counter.vue'

/** Slides from `items`, which works in both modes. */
defineProps<{ settings?: Record<string, any>, items?: any[], widths?: string[], stateful?: boolean }>()

const slider = shallowRef<SlickRef>()

function setSlider(el: any) {
  slider.value = el
}

defineExpose({ getSlider: () => slider.value })
</script>

<template>
  <Slider v-bind="settings" :ref="setSlider" :items="items">
    <template #default="{ item, index }">
      <div class="card" :style="widths ? { width: widths[index] } : undefined">
        <Counter v-if="stateful" :label="item" />
        <h3 v-else>
          {{ item }}
        </h3>
      </div>
    </template>
  </Slider>
</template>
