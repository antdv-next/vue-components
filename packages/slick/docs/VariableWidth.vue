<script setup lang="ts">
import Slider from '../src'

const widths = [100, 200, 75, 300, 225, 175]

const settings = {
  className: 'slider variable-width',
  dots: true,
  infinite: true,
  centerMode: true,
  slidesToShow: 1,
  slidesToScroll: 1,
  variableWidth: true,
}
</script>

<template>
  <div class="slider-container">
    <Slider :items="widths" v-bind="settings">
      <template #default="{ item }">
        <div :style="{ width: `${item}px` }">
          <p>{{ item }}</p>
        </div>
      </template>
    </Slider>
  </div>
</template>
