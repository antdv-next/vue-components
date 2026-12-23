<script setup lang="ts">
import { ref } from 'vue'
import Tooltip from '../src'
import './assets/bootstrap.less'

const visible = ref(false)
const destroyed = ref(false)

function handleDestroy() {
  destroyed.value = true
}

function handleChange(event: Event) {
  const { value } = event.target as HTMLInputElement
  visible.value = value.length === 0
}
</script>

<template>
  <div v-if="!destroyed">
    <div style="margin-top: 100px; margin-left: 100px; margin-bottom: 100px">
      <Tooltip
        :visible="visible"
        :motion="{ name: 'vc-tooltip-zoom' }"
        :trigger="[]"
        :styles="{ root: { zIndex: 1000 } }"
      >
        <input @input="handleChange">
        <template #overlay>
          <span>required!</span>
        </template>
      </Tooltip>
    </div>
    <button type="button" @click="handleDestroy">
      destroy
    </button>
  </div>
</template>
