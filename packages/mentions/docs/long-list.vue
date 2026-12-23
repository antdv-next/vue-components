<script setup lang="ts">
import Mentions, { useUnstableContextProvider } from '@v-c/mentions'
import { shallowRef } from 'vue'
import './onScroll.less'

/** `open` is only for a preview like this one. */
const open = shallowRef(true)
useUnstableContextProvider({ open })

const scrolled = shallowRef(0)
const options = Array.from({ length: 200 }, (_, index) => ({ value: `item-${index}`, label: `item-${index}` }))

function onPopupScroll(event: UIEvent) {
  scrolled.value = (event.target as HTMLElement).scrollTop
}
</script>

<template>
  <div>
    <Mentions
      :rows="3"
      default-value="Hello @ World @"
      popup-class-name="on-scroll"
      :options="options"
      @popup-scroll="onPopupScroll"
    />
    <button type="button" class="toggle" @click="open = !open">
      toggle
    </button>
    <span class="scrolled">{{ scrolled }}</span>
  </div>
</template>
