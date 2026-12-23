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
    <Slider :items="[1, 2, 3, 4, 5, 6]" v-bind="settings">
      <template #default="{ item }">
        <CustomSlide :index="item" />
      </template>
    </Slider>
  </div>
</template>
