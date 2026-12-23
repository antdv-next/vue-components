<script setup lang="ts">
import Slider from '../src'

const slides = [1, 2, 3, 4, 5, 6]

const settings = {
  dots: true,
  infinite: true,
  slidesToShow: 3,
  slidesToScroll: 1,
  vertical: true,
  verticalSwiping: true,
  swipeToSlide: true,
  beforeChange: (currentSlide: number, nextSlide: number) => {
    console.log('before change', currentSlide, nextSlide)
  },
  afterChange: (currentSlide: number) => {
    console.log('after change', currentSlide)
  },
}
</script>

<template>
  <div class="slider-container">
    <Slider :items="slides" v-bind="settings">
      <template #default="{ item }">
        <div>
          <h3>{{ item }}</h3>
        </div>
      </template>
    </Slider>
  </div>
</template>
