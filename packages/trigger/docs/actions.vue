<script setup lang="ts">
import type { ActionType } from '../src'
import { reactive, ref } from 'vue'
import Trigger from '../src'
import { motion, placements, popupStyle } from './parts/placements'
import './assets/index.less'

const actions: ActionType[] = ['hover', 'click', 'focus']
const state = reactive({ action: 'click' as ActionType, placement: 'bottom', arrow: true, mask: false, disabled: false, wide: false })
const count = ref(0)
const log = ref<string[]>([])
const trigger = ref()
</script>

<template>
  <p>
    <select v-model="state.action">
      <option v-for="action in actions" :key="action">
        {{ action }}
      </option>
    </select>
    <select v-model="state.placement">
      <option v-for="(_, name) in placements" :key="name">
        {{ name }}
      </option>
    </select>
    <label><input v-model="state.arrow" type="checkbox"> arrow</label>
    <label><input v-model="state.mask" type="checkbox"> mask</label>
    <label><input v-model="state.disabled" type="checkbox"> disabled</label>
    <label><input v-model="state.wide" type="checkbox"> wide target</label>
    <button type="button" @click="trigger.forceAlign()">
      forceAlign
    </button>
  </p>
  <div style="padding: 80px 200px">
    <Trigger
      ref="trigger"
      :action="state.action"
      :popup-placement="state.placement"
      :builtin-placements="placements"
      :arrow="state.arrow"
      :mask="state.mask"
      :disabled="state.disabled"
      :popup-style="popupStyle"
      :popup-motion="motion"
      @open-change="(open: boolean) => log.push(`open ${open}`)"
      :after-open-change="(open: boolean) => log.push(`after ${open}`)"
    >
      <button type="button" class="target" :style="{ width: state.wide ? '200px' : '80px' }">
        target
      </button>
      <template #popup>
        <button type="button" class="count" @click="count++">
          count {{ count }}
        </button>
      </template>
    </Trigger>
  </div>
  <p class="log">
    {{ log.slice(-4).join(', ') }}
  </p>
</template>
