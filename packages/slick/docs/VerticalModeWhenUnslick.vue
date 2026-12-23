<script setup lang="ts">
import Slider from '../src'

const settings = {
  dots: true,
  infinite: true,
  slidesToShow: 3,
  slidesToScroll: 1,
  vertical: true,
  verticalSwiping: true,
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
    <h2>Vertical Mode When Unslick</h2>
    <Slider :items="[1, 2]" v-bind="settings">
      <template #default="{ item }">
        <div>
          <h3>{{ item }}</h3>
        </div>
      </template>
    </Slider>
  </div>
</template>
