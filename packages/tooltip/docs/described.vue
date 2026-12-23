<script setup lang="ts">
import { ref } from 'vue'
import Tooltip from '../src'
import Field from './parts/Field.vue'
import './assets/bootstrap.less'

const own = ref(true)
const second = ref(false)
</script>

<template>
  <p>
    <label><input v-model="own" type="checkbox"> description of its own</label>
    <label><input v-model="second" type="checkbox"> second target</label>
  </p>
  <p id="own-description">
    Description of the target. An open tooltip is added to it.
  </p>
  <div style="display: flex; gap: 160px; padding: 60px">
    <Tooltip placement="bottom" overlay="added while it is open">
      <button v-if="!second" type="button" :aria-describedby="own ? 'own-description' : undefined">
        target
      </button>
      <a v-else href="#" @click.prevent>another target</a>
    </Tooltip>
    <Tooltip placement="bottom" overlay="At the input" :trigger="['hover', 'focus']">
      <Field label="A component" />
    </Tooltip>
  </div>
</template>
