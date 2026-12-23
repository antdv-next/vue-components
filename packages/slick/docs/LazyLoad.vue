<script setup lang="ts">
import Slider from '../src'
import { imageUrls } from './shared'

const settings = {
  dots: true,
  lazyLoad: true,
  infinite: true,
  speed: 500,
  slidesToShow: 1,
  slidesToScroll: 1,
  initialSlide: 2,
}
</script>

<template>
  <div class="slider-container">
    <Slider :items="imageUrls" v-bind="settings">
      <template #default="{ item }">
        <div>
          <img :src="item">
        </div>
      </template>
    </Slider>
  </div>
</template>
