<script setup lang="ts">
import Mentions from '../src'
import './textarea.less'

const options = [
  {
    value: 'light',
    label: 'Light',
  },
  {
    value: 'bamboo',
    label: 'Bamboo',
  },
  {
    value: 'cat',
    label: 'Cat',
  },
]
</script>

<template>
  <div>
    <Mentions
      placeholder="disabled"
      disabled
      :options="options"
    />

    <Mentions
      placeholder="readonly"
      read-only
      :options="options"
    />

    <div :style="{ paddingTop: '100px' }">
      <Mentions
        placeholder="Support AutoSize"
        auto-size
        transition-name="motion-zoom"
        :options="options"
      />
    </div>

    <div :style="{ paddingTop: '100px' }">
      <Mentions
        placeholder="placement: top"
        placement="top"
        transition-name="motion-zoom"
        :options="options"
      />
    </div>

    <div :style="{ padding: '100px 0', width: '200px', direction: 'rtl' }">
      <Mentions
        placeholder="direction: rtl"
        direction="rtl"
        transition-name="motion-zoom"
        :options="options"
      />
    </div>
  </div>
</template>
