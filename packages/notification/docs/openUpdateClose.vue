<script setup lang="ts">
import type { Placement } from '../src'
import { ref } from 'vue'
import { useNotification } from '../src'
import motion from './motion'
import './index.less'

const log = ref<string[]>([])
const placement = ref<Placement>('topRight')
const placements: Placement[] = ['top', 'topLeft', 'topRight', 'bottom', 'bottomLeft', 'bottomRight']

const [api, ContextHolder] = useNotification({
  motion,
  closable: true,
  onAllRemoved: () => log.value.push('all removed'),
})

let count = 0
function open(duration?: number | false) {
  count += 1
  const text = `Notice ${count}`
  api.open({
    title: text,
    description: `${'A line of text. '.repeat(count % 3 * 4 + 1)}`,
    duration,
    placement: placement.value,
    onClose: () => log.value.push(`${text} closed`),
  })
}

function update() {
  count += 1
  api.open({ key: 'fixed', title: `Updated ${count}`, description: 'Taller\n'.repeat(count % 4), duration: false, placement: placement.value })
}
</script>

<template>
  <p>
    <select v-model="placement">
      <option v-for="item in placements" :key="item">
        {{ item }}
      </option>
    </select>
    <button @click="open()">
      Open for 4.5 s
    </button>
    <button @click="open(false)">
      Open until closed
    </button>
    <button @click="update">
      Open or update one key
    </button>
    <button @click="api.close('fixed')">
      Close that key
    </button>
    <button @click="api.destroy()">
      Destroy
    </button>
  </p>
  <p>{{ log.join(', ') }}</p>
  <ContextHolder />
</template>
