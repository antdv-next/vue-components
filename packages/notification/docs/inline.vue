<script setup lang="ts">
import type { NotificationListConfig } from '../src'
import { shallowRef } from 'vue'
import { Notification, NotificationList } from '../src'
import motion from './motion'
import './index.less'

const items = shallowRef<NotificationListConfig[]>([
  { key: 'a', title: 'First', description: 'A longer description\nof two lines', duration: false, closable: true },
  { key: 'b', title: 'Second', duration: false, closable: true },
])
const height = shallowRef(1)

function change() {
  height.value = height.value % 4 + 1
  items.value = items.value.map(item => ({ ...item, description: 'Line\n'.repeat(height.value) }))
}
</script>

<template>
  <div style="position: relative; height: 80px; width: 360px">
    <Notification prefix-cls="vc-notification" icon="i" title="A single notice" description="It has no timer" :duration="false" />
  </div>
  <button @click="change">
    Change the heights
  </button>
  <div style="position: relative; height: 320px; transform: translateX(0)">
    <NotificationList
      placement="topLeft"
      :config-list="items"
      :motion="motion"
      @notice-close="key => items = items.filter(item => item.key !== key)"
    />
  </div>
</template>
