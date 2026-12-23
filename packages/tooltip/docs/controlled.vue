<script setup lang="ts">
import { ref } from 'vue'
import Tooltip from '../src'
import './assets/bootstrap.less'

const visible = ref(false)
const destroy = ref(false)
const log = ref<string[]>([])
const tooltip = ref()
</script>

<template>
  <p>
    <label><input v-model="visible" type="checkbox"> visible</label>
    <label><input v-model="destroy" type="checkbox"> destroyOnHidden</label>
    <button type="button" @click="tooltip.forceAlign()">
      forceAlign
    </button>
  </p>
  <div style="padding: 60px 200px">
    <Tooltip
      ref="tooltip"
      :visible="visible"
      trigger="click"
      placement="top"
      :motion="{ name: 'vc-tooltip-zoom' }"
      :destroy-on-hidden="destroy"
      force-render
      :on-visible-change="open => { visible = open; log.push(`visible ${open}`) }"
      :after-visible-change="open => log.push(`after ${open}`)"
      overlay="Controlled"
    >
      <button type="button">
        click
      </button>
    </Tooltip>
  </div>
  <p>{{ log.slice(-4).join(', ') }}</p>
</template>
