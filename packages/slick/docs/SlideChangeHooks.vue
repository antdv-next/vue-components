<script setup lang="ts">
import { ref } from 'vue'
import Slider from '../src'

const slides = [1, 2, 3, 4, 5, 6]

const oldSlide = ref(0)
const activeSlide = ref(0)
const activeSlide2 = ref(0)

const settings = {
  dots: true,
  infinite: true,
  speed: 1000,
  slidesToShow: 1,
  slidesToScroll: 1,
  beforeChange: (current: number, next: number) => {
    oldSlide.value = current
    activeSlide.value = next
  },
  afterChange: (current: number) => {
    activeSlide2.value = current
  },
}
</script>

<template>
  <div class="slider-container">
    <h2>beforeChange and afterChange hooks</h2>
    <p>
      BeforeChange =&gt; oldSlide:
      <strong>{{ oldSlide }}</strong>
    </p>
    <p>
      BeforeChange =&gt; activeSlide:
      <strong>{{ activeSlide }}</strong>
    </p>
    <p>
      AfterChange =&gt; activeSlide:
      <strong>{{ activeSlide2 }}</strong>
    </p>
    <Slider :items="slides" v-bind="settings">
      <template #default="{ item }">
        <div>
          <h3>{{ item }}</h3>
        </div>
      </template>
    </Slider>
  </div>
</template>
