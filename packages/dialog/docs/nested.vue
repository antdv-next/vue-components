<script setup lang="ts">
import { ref } from 'vue'
import Dialog from '../src'
import './assets/index.less'

const outer = ref(false)
const inner = ref(false)
</script>

<template>
  <button type="button" class="open" @click="outer = true">
    open
  </button>
  <Dialog :visible="outer" animation="zoom" mask-animation="fade" title="Outer" @close="outer = false">
    <button type="button" class="open-inner" @click="inner = true">
      open another one, Escape closes that first
    </button>
    <Dialog :visible="inner" animation="zoom" mask-animation="fade" title="Inner" :width="300" @close="inner = false">
      <input class="inner-field">
    </Dialog>
  </Dialog>
</template>
