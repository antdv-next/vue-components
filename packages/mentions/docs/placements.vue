<script setup lang="ts">
import Mentions from '@v-c/mentions'
import './textarea.less'

const options = [{ value: 'light', label: 'Light' }, { value: 'bamboo', label: 'Bamboo' }, { value: 'cat', label: 'Cat' }]
</script>

<template>
  <div style="padding: 120px 0">
    <Mentions class="top" placeholder="top" placement="top" :options="options" transition-name="motion-zoom" />
    <Mentions class="size" placeholder="autoSize" auto-size :options="options" transition-name="motion-zoom" />
    <div style="width: 200px; direction: rtl">
      <Mentions class="rtl" placeholder="rtl" direction="rtl" :options="options" />
    </div>
    <Mentions class="disabled" placeholder="disabled" disabled :options="options" />
    <Mentions class="readonly" placeholder="readonly" read-only :options="options" />
  </div>
</template>
