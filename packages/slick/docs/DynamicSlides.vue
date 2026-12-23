<script setup lang="ts">
import { ref } from 'vue'
import Slider from '../src'

const slides = ref([1, 2, 3, 4, 5, 6])

function handleClick() {
  slides.value = slides.value.length === 6
    ? [1, 2, 3, 4, 5, 6, 7, 8, 9]
    : [1, 2, 3, 4, 5, 6]
}

const settings = {
  dots: true,
  infinite: true,
  speed: 500,
  slidesToShow: 3,
  slidesToScroll: 3,
}
</script>

<template>
  <div class="slider-container">
    <button class="button" @click="handleClick">
      Click to change slide count
    </button>
    <Slider :items="slides" v-bind="settings">
      <template #default="{ item }">
        <div>
          <h3>{{ item }}</h3>
        </div>
      </template>
    </Slider>
  </div>
</template>
