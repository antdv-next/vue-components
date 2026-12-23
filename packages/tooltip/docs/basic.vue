<script setup lang="ts">
import type { ActionType } from '@v-c/trigger'
import { reactive } from 'vue'
import Tooltip from '../src'
import { placements } from '../src/placements'
import './assets/bootstrap.less'

const actions: ActionType[] = ['hover', 'click', 'focus', 'contextMenu']
const state = reactive({ trigger: 'hover' as ActionType, placement: 'right', showArrow: true, delay: 0 })
</script>

<template>
  <p>
    <select v-model="state.trigger">
      <option v-for="action in actions" :key="action">
        {{ action }}
      </option>
    </select>
    <select v-model="state.placement">
      <option v-for="(_, name) in placements" :key="name">
        {{ name }}
      </option>
    </select>
    <label><input v-model="state.showArrow" type="checkbox"> arrow</label>
    <label>delay <input v-model.number="state.delay" type="number" step="0.1"></label>
  </p>
  <div style="padding: 100px 200px">
    <Tooltip
      :trigger="state.trigger"
      :placement="state.placement"
      :show-arrow="state.showArrow"
      :mouse-enter-delay="state.delay"
      overlay="Tooltip content"
    >
      <button type="button" class="target">
        target
      </button>
    </Tooltip>
  </div>
</template>
