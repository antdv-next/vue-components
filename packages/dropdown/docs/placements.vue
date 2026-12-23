<script setup lang="ts">
import type { ActionType } from '@v-c/trigger'
import { reactive, ref } from 'vue'
import Dropdown from '../src'
import placements from '../src/placements'
import Options from './parts/Options.vue'
import './assets/index.less'

const actions: ActionType[] = ['hover', 'click', 'contextMenu']
const state = reactive({ trigger: 'hover' as ActionType, placement: 'bottomLeft', arrow: false, wide: true })
const selected = ref('')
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
    <label><input v-model="state.arrow" type="checkbox"> arrow</label>
    <label><input v-model="state.wide" type="checkbox"> as wide as the target</label>
  </p>
  <div style="padding: 120px 200px">
    <Dropdown
      :trigger="state.trigger"
      :placement="(state.placement as any)"
      :arrow="state.arrow"
      :min-overlay-width-match-trigger="state.wide"
      animation="slide-up"
    >
      <button type="button" class="target" style="width: 200px">
        {{ selected || 'select' }}
      </button>
      <template #overlay>
        <Options :items="['one', 'two', 'three']" :selected="[selected]" @select="selected = $event" />
      </template>
    </Dropdown>
  </div>
</template>
