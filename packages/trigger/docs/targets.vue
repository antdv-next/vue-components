<script setup lang="ts">
import { ref } from 'vue'
import Trigger from '../src'
import Field from './parts/Field.vue'
import { placements, popupStyle } from './parts/placements'
import './assets/index.less'

const text = ref('text')
const shown = ref(true)
</script>

<template>
  <p>
    <input v-model="text">
    <label><input v-model="shown" type="checkbox"> second target</label>
  </p>
  <div style="display: flex; gap: 120px; padding: 40px">
    <Trigger action="click" popup-placement="bottom" :builtin-placements="placements" :popup-style="popupStyle" :popup="() => `From a function: ${text}`">
      <Field label="A component" class="field" />
    </Trigger>
    <Trigger action="hover" popup-placement="bottom" :builtin-placements="placements" :popup-style="popupStyle">
      <template #target="{ open, bind, setRef }">
        <button v-if="shown" :ref="setRef" type="button" class="bound" v-bind="bind">
          binds by itself, {{ open ? 'open' : 'closed' }}
        </button>
        <a v-else :ref="setRef" class="bound" v-bind="bind">another one</a>
      </template>
      <template #popup>
        {{ text }}
      </template>
    </Trigger>
  </div>
</template>
