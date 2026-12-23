<script setup lang="ts">
import { ref } from 'vue'
import Tour from '../src'
import './assets/basic.less'

const target = ref<HTMLElement>()
const open = ref(false)
</script>

<template>
  <p>
    <button type="button" class="open" @click="open = !open">
      {{ open ? 'close' : 'open' }}
    </button>
  </p>
  <div style="position: relative; height: 260px; margin: 40px; overflow: hidden; border: 1px solid #ccc">
    <button ref="target" type="button" class="ant-target" style="margin: 60px 160px">
      target
    </button>
    <Tour
      :steps="[{ title: 'Inline', description: 'The mask covers only this box', target: () => target }]"
      :open="open"
      :get-popup-container="false"
      :on-close="() => open = false"
    />
  </div>
</template>
