<script setup lang="ts">
import Slick from '@v-c/slick'

defineProps<{ rows: boolean[] }>()

const Slider: any = Slick
/** The version before the migration takes its slides from child elements only. */
const hasItems = 'items' in Slider.props
const slides = [1, 2, 3, 4]
</script>

<template>
  <template v-if="hasItems">
    <Slider v-for="(on, i) in rows" :key="i" :items="slides" dots :slides-to-show="on ? 2 : 1">
      <template #default="{ item }">
        <div>{{ item }}</div>
      </template>
    </Slider>
  </template>
  <template v-else>
    <Slider v-for="(on, i) in rows" :key="i" dots :slides-to-show="on ? 2 : 1">
      <div v-for="item in slides" :key="item">
        {{ item }}
      </div>
    </Slider>
  </template>
</template>
