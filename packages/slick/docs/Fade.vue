<script setup lang="ts">
import Slider from '../src'
import { imageUrls } from './shared'

const settings = {
  dots: true,
  fade: true,
  infinite: true,
  speed: 500,
  slidesToShow: 1,
  slidesToScroll: 1,
  waitForAnimate: false,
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
