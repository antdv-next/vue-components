<script setup lang="ts">
import { ref } from 'vue'
import Mentions from '../src'

const value = ref('hello world')
</script>

<template>
  <div>
    <p>Uncontrolled</p>
    <Mentions allow-clear />
    <p>Controlled</p>
    <Mentions
      :value="value"
      allow-clear
      @change="value = $event"
    />
  </div>
</template>
