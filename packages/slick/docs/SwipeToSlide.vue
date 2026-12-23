<script setup lang="ts">
import Slider from '../src'

const slides = [1, 2, 3, 4, 5, 6, 7, 8, 9]

const settings = {
  className: 'center',
  infinite: true,
  centerPadding: '60px',
  slidesToShow: 5,
  swipeToSlide: true,
  afterChange: (index: number) => {
    console.log(`Slider Changed to: ${index + 1}, background: #222; color: #bada55`)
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
