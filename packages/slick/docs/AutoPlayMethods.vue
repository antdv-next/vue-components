<script setup lang="ts">
import type { SlickRef } from '../src'
import { ref } from 'vue'
import Slider from '../src'

const slides = [1, 2, 3, 4, 5, 6]

const sliderRef = ref<SlickRef | null>(null)

function play() {
  sliderRef.value?.slickPlay()
}

function pause() {
  sliderRef.value?.slickPause()
}

const settings = {
  dots: true,
  infinite: true,
  slidesToShow: 3,
  slidesToScroll: 1,
  autoplay: true,
  autoplaySpeed: 2000,
}
</script>

<template>
  <div class="slider-container">
    <h2>Auto Play & Pause with buttons</h2>
    <Slider ref="sliderRef" :items="slides" v-bind="settings">
      <template #default="{ item }">
        <div>
          <h3>{{ item }}</h3>
        </div>
      </template>
    </Slider>
    <div style="text-align: center">
      <button class="button" @click="play">
        Play
      </button>
      <button class="button" @click="pause">
        Pause
      </button>
    </div>
  </div>
</template>
