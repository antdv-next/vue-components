<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import Slider from '../src'
import PageImage from './parts/PageImage.vue'
import { imageUrls } from './shared'

const settings = {
  customPaging: (i: number) => createNode(PageImage, () => ({ src: imageUrls[i] })),
  dots: true,
  dotsClass: 'slick-dots slick-thumb',
  infinite: true,
  speed: 500,
  slidesToShow: 1,
  slidesToScroll: 1,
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
