<script setup lang="ts">
import { ref } from 'vue'
import Slider from '../src'

const slides = [1, 2, 3, 4, 5, 6]

const display = ref(true)
const width = ref(600)

const settings = {
  dots: true,
  infinite: true,
  speed: 500,
  slidesToShow: 3,
  slidesToScroll: 1,
}
</script>

<template>
  <div class="slider-container">
    <h2>Resizable Collapsible</h2>
    <button class="button" @click="width += 100">
      increase
    </button>
    <button class="button" @click="width -= 100">
      decrease
    </button>
    <button class="button" @click="display = !display">
      toggle
    </button>
    <div
      :style="{
        width: `${width}px`,
        display: display ? 'block' : 'none',
      }"
    >
      <Slider :items="slides" v-bind="settings">
        <template #default="{ item }">
          <div>
            <h3>{{ item }}</h3>
          </div>
        </template>
      </Slider>
    </div>
  </div>
</template>
