<script setup lang="ts">
import type { SlickRef } from '../src'
import { ref } from 'vue'
import Slider from '../src'
import { imageUrls } from './shared'

const slideIndex = ref(0)
const updateCount = ref(0)
const sliderRef = ref<SlickRef | null>(null)

const settings = {
  dots: false,
  infinite: true,
  speed: 500,
  slidesToShow: 1,
  slidesToScroll: 1,
  afterChange: () => {
    updateCount.value += 1
  },
  beforeChange: (_current: number, next: number) => {
    slideIndex.value = next
  },
}

function onRangeChange(event: Event) {
  const value = Number((event.target as HTMLInputElement).value)
  sliderRef.value?.slickGoTo(value)
}
</script>

<template>
  <div class="slider-container">
    <p>
      Total updates:{{ updateCount }}
    </p>
    <input
      type="range"
      min="0"
      max="3"
      :value="slideIndex"
      @input="onRangeChange"
    >
    <Slider ref="sliderRef" :items="imageUrls" v-bind="settings">
      <template #default="{ item }">
        <div>
          <img :src="item">
        </div>
      </template>
    </Slider>
  </div>
</template>
