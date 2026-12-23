<script setup lang="ts">
import type { NotificationConfig } from '../src'
import { computed, ref } from 'vue'
import { useNotification } from '../src'
import motion from './motion'
import './index.less'

const enabled = ref(true)
const threshold = ref(3)
const config = computed<NotificationConfig>(() => ({
  motion,
  closable: true,
  duration: false,
  stack: enabled.value && { threshold: threshold.value, offset: 8 },
}))
const [api, ContextHolder] = useNotification(config)

let count = 0
function open() {
  count += 1
  api.open({ title: `Stacked ${count}`, description: 'Hover the list to expand it.\n'.repeat(count % 3 + 1) })
}
</script>

<template>
  <p>
    <button @click="open">
      Open
    </button>
    <button @click="api.destroy()">
      Destroy
    </button>
    <label><input v-model="enabled" type="checkbox"> stack</label>
    <label>threshold <input v-model.number="threshold" type="number" min="1" max="5"></label>
  </p>
  <ContextHolder />
</template>
