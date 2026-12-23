<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import Slider from '../src'
import SampleArrow from './parts/SampleArrow.vue'

const slides = [1, 2, 3, 4, 5, 6]

const settings = {
  dots: true,
  infinite: true,
  slidesToShow: 3,
  slidesToScroll: 1,
  nextArrow: () => createNode(SampleArrow, () => ({ color: 'red' })),
  prevArrow: () => createNode(SampleArrow, () => ({ color: 'green' })),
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
