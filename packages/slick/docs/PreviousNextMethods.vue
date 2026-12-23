<script setup lang="ts">
import type { SlickRef } from '../src'
import { ref } from 'vue'
import Slider from '../src'

const slides = [1, 2, 3, 4, 5, 6]

const sliderRef = ref<SlickRef | null>(null)

function next() {
  sliderRef.value?.slickNext()
}

function previous() {
  sliderRef.value?.slickPrev()
}

const settings = {
  dots: true,
  infinite: true,
  speed: 500,
  slidesToShow: 1,
  slidesToScroll: 1,
}
</script>

<template>
  <div class="slider-container">
    <Slider ref="sliderRef" :items="slides" v-bind="settings">
      <template #default="{ item }">
        <div>
          <h3>{{ item }}</h3>
        </div>
      </template>
    </Slider>
    <div style="text-align: center">
      <button class="button" @click="previous">
        Previous
      </button>
      <button class="button" @click="next">
        Next
      </button>
    </div>
  </div>
</template>
