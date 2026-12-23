<script setup lang="ts">
import { useNotification } from '../src'
import motion from './motion'
import './index.less'

const [api, ContextHolder] = useNotification({ motion, maxCount: 3, placement: 'topLeft' })
let count = 0
function open() {
  count += 1
  api.open({ description: `Only the last three stay: ${count}` })
}
</script>

<template>
  <p>
    <button @click="open">
      Open
    </button>
  </p>
  <ContextHolder />
</template>
