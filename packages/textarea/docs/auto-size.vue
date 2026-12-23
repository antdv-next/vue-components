<script setup lang="ts">
import Textarea from '../src'
import './assets/index.less'
</script>

<template>
  <div style="width: 300px">
    <Textarea prefix-cls="vc-textarea" default-value="Autosize height based on content lines." auto-size />
    <Textarea
      prefix-cls="vc-textarea"
      default-value="Autosize height with minimum and maximum number of lines."
      :auto-size="{ minRows: 2, maxRows: 6 }"
    />
  </div>
</template>
