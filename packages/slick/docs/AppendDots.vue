<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import Slider from '../src'
import DotsBox from './parts/DotsBox.vue'
import PageNumber from './parts/PageNumber.vue'

const slides = [1, 2, 3, 4, 5, 6]

const settings = {
  dots: true,
  infinite: true,
  speed: 500,
  slidesToShow: 1,
  slidesToScroll: 1,
  appendDots: (dots: any) => createNode(DotsBox, undefined, { default: () => dots }),
  customPaging: (i: number) => createNode(PageNumber, () => ({ page: i + 1 })),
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
