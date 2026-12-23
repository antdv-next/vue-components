<script setup lang="ts">
import { ref } from 'vue'
import Dropdown from '../src'
import Options from './parts/Options.vue'
import './assets/index.less'

const open = ref(false)
const selected = ref<string[]>([])

function toggle(item: string) {
  selected.value = selected.value.includes(item)
    ? selected.value.filter(other => other !== item)
    : [...selected.value, item]
}
</script>

<template>
  <div style="padding: 40px">
    <Dropdown :trigger="['click']" :open="open" :on-open-change="value => open = value">
      <button type="button" class="target">
        {{ selected.join(', ') || 'nothing' }}
      </button>
      <template #overlay>
        <Options :items="['one', 'two', 'three']" :selected="selected" @select="toggle" />
      </template>
    </Dropdown>
  </div>
</template>
