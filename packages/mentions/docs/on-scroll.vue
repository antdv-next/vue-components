<script setup lang="ts">
import { ref } from 'vue'
import Mentions, { useUnstableContextProvider } from '../src'
import './onScroll.less'

const open = ref(true)
useUnstableContextProvider({ open })

const options = Array.from({ length: 1000 }).map((_, index) => ({
  value: `item-${index}`,
  label: `item-${index}`,
}))

function onPopupScroll(event: UIEvent) {
  console.log(event)
}
</script>

<template>
  <Mentions
    :rows="3"
    default-value="Hello @ World @"
    popup-class-name="on-scroll"
    :options="options"
    @popup-scroll="onPopupScroll"
  />
</template>
