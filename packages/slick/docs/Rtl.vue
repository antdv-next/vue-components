<script setup lang="ts">
import Slider from '../src'

const slides = [1, 2, 3, 4, 5, 6]

const settings = {
  dots: true,
  infinite: true,
  slidesToShow: 3,
  slidesToScroll: 1,
  autoplay: true,
  autoplaySpeed: 2000,
  rtl: true,
}
</script>

<template>
  <div class="slider-container">
    <h2>Right to Left</h2>
    <Slider :items="slides" v-bind="settings">
      <template #default="{ item }">
        <div>
          <h3>{{ item }}</h3>
        </div>
      </template>
    </Slider>
  </div>
</template>
