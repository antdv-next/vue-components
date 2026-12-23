<script setup lang="ts">
import { ref } from 'vue'
import Rate from '../src'

const value = ref(2.5)
const hovered = ref<number>()
const allowHalf = ref(true)
const allowClear = ref(true)
const rtl = ref(false)
const rate = ref<InstanceType<typeof Rate>>()
</script>

<template>
  <p>
    <label><input v-model="allowHalf" type="checkbox"> allowHalf</label>
    <label><input v-model="allowClear" type="checkbox"> allowClear</label>
    <label><input v-model="rtl" type="checkbox"> rtl</label>
    <button @click="rate?.focus()">
      focus, then use the arrow keys
    </button>
  </p>
  <Rate
    ref="rate"
    :value="value"
    :allow-half="allowHalf"
    :allow-clear="allowClear"
    :direction="rtl ? 'rtl' : 'ltr'"
    style="font-size: 40px"
    @change="value = $event"
    @hover-change="hovered = $event"
  />
  <p>value: <span class="value">{{ value }}</span>, hovered: <span class="hovered">{{ hovered ?? '-' }}</span></p>
</template>
