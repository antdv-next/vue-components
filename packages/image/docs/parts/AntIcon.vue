<script setup lang="ts">
defineProps<{
  name: string
  paths: string[]
  fillRule?: 'evenodd'
  rotate?: number
}>()
</script>

<template>
  <span role="img" :aria-label="name" :class="`anticon anticon-${name}`">
    <svg
      viewBox="64 64 896 896"
      width="1em"
      height="1em"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      :data-icon="name"
      :fill-rule="fillRule"
      :style="rotate ? { transform: `rotate(${rotate}deg)` } : undefined"
    >
      <path v-for="path in paths" :key="path" :d="path" />
    </svg>
  </span>
</template>

<style>
.anticon {
  display: inline-block;
  color: inherit;
  font-style: normal;
  line-height: 0;
  text-align: center;
  text-transform: none;
  vertical-align: -0.125em;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.anticon > * {
  line-height: 1;
}

.anticon svg {
  display: inline-block;
}
</style>
