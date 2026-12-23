<script setup lang="ts">
import Slider from '../src'
import CustomSlide from './parts/CustomSlide.vue'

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
    <Slider v-bind="settings">
      <CustomSlide :index="1" />
      <CustomSlide :index="2" />
      <CustomSlide :index="3" />
      <CustomSlide :index="4" />
      <CustomSlide :index="5" />
      <CustomSlide :index="6" />
    </Slider>
  </div>
</template>
