<script setup lang="ts">
import Slider from '../src'

const slides = [1, 2, 3, 4, 5, 6]

const settings = {
  focusOnSelect: true,
  infinite: true,
  slidesToShow: 3,
  slidesToScroll: 1,
  speed: 500,
}
</script>

<template>
  <div class="slider-container">
    <div>Click on any slide to select and make it current slide</div>
    <Slider :items="slides" v-bind="settings">
      <template #default="{ item }">
        <div>
          <h3>{{ item }}</h3>
        </div>
      </template>
    </Slider>
  </div>
</template>
