<script setup lang="ts">
import type { SlickRef } from '../src'
import { onMounted, ref } from 'vue'
import Slider from '../src'

const slides = [1, 2, 3, 4, 5, 6]

const sliderRef1 = ref<SlickRef | null>(null)
const sliderRef2 = ref<SlickRef | null>(null)
const nav1 = ref<SlickRef | null>(null)
const nav2 = ref<SlickRef | null>(null)

onMounted(() => {
  nav1.value = sliderRef1.value
  nav2.value = sliderRef2.value
})
</script>

<template>
  <div class="slider-container">
    <h2>Slider Syncing (AsNavFor)</h2>
    <h4>First Slider</h4>
    <Slider ref="sliderRef1" :items="slides" :as-nav-for="nav2">
      <template #default="{ item }">
        <div>
          <h3>{{ item }}</h3>
        </div>
      </template>
    </Slider>
    <h4>Second Slider</h4>
    <Slider
      ref="sliderRef2"
      :items="slides"
      :as-nav-for="nav1"
      :slides-to-show="3"
      swipe-to-slide
      focus-on-select
    >
      <template #default="{ item }">
        <div>
          <h3>{{ item }}</h3>
        </div>
      </template>
    </Slider>
  </div>
</template>
