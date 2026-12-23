<script setup lang="ts">
import Slider from '../src'

const slides = [[], ['Hello'], ['See ....', 'Height is adaptive'], [], [], []]

const settings = {
  className: '',
  dots: true,
  infinite: true,
  slidesToShow: 1,
  slidesToScroll: 1,
  adaptiveHeight: true,
}
</script>

<template>
  <div class="slider-container">
    <Slider :items="slides" v-bind="settings">
      <template #default="{ item, index }">
        <div>
          <h3>{{ index + 1 }}</h3>
          <p v-for="line in item" :key="line">
            {{ line }}
          </p>
        </div>
      </template>
    </Slider>
  </div>
</template>
