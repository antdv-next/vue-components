<script setup lang="ts">
import { ref } from 'vue'
import Tooltip from '../src'
import './assets/bootstrap.less'

const text = ref('text')
const count = ref(0)
</script>

<template>
  <p><input v-model="text"></p>
  <div style="display: flex; gap: 160px; padding: 60px">
    <Tooltip placement="bottom" :overlay="text">
      <button type="button">
        prop
      </button>
    </Tooltip>
    <Tooltip placement="bottom" :overlay="() => `From a function: ${text}`">
      <button type="button">
        function
      </button>
    </Tooltip>
    <Tooltip placement="bottom" :styles="{ container: { background: 'teal' } }" :class-names="{ container: 'own' }">
      <button type="button">
        slot
      </button>
      <template #overlay>
        <b>{{ text }}</b>
        <button type="button" @click="count++">
          {{ count }}
        </button>
      </template>
    </Tooltip>
  </div>
</template>
