<script setup lang="ts">
import { shallowRef } from 'vue'
import Segmented from '../src'

const direction = shallowRef<'rtl' | 'ltr'>('rtl')
</script>

<template>
  <div class="wrapper">
    <button type="button" @click="direction = direction === 'rtl' ? 'ltr' : 'rtl'">
      {{ direction }}
    </button>
  </div>
  <Segmented name="rtl" :options="['iOS', 'Android', 'Web']" :direction="direction" />
</template>
