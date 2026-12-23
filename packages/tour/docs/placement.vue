<script setup lang="ts">
import type { PlacementType } from '../src/placements'
import { computed, reactive, ref } from 'vue'
import Tour from '../src'
import { placements } from '../src/placements'
import './assets/basic.less'

const target = ref<HTMLElement>()
const state = reactive({ open: false, placement: 'bottom' as PlacementType, offset: 6, radius: 2, center: false })
const steps = computed(() => [{ title: 'Title', description: 'Description of the step', target: () => target.value, placement: state.placement }])
</script>

<template>
  <p>
    <button type="button" class="open" @click="state.open = !state.open">
      {{ state.open ? 'close' : 'open' }}
    </button>
    <select v-model="state.placement">
      <option v-for="(_, name) in placements" :key="name">
        {{ name }}
      </option>
    </select>
    <label>offset <input v-model.number="state.offset" type="number"></label>
    <label>radius <input v-model.number="state.radius" type="number"></label>
    <label><input v-model="state.center" type="checkbox"> pointAtCenter</label>
  </p>
  <div style="padding: 160px 300px">
    <button ref="target" type="button" class="ant-target">
      target
    </button>
  </div>
  <Tour
    :steps="steps"
    :open="state.open"
    :mask="false"
    :gap="{ offset: state.offset, radius: state.radius }"
    :arrow="{ pointAtCenter: state.center }"
    :on-close="() => state.open = false"
  />
</template>
