<script setup lang="ts">
import { ref } from 'vue'
import Dropdown from '../src'
import Options from './parts/Options.vue'
import './assets/index.less'

const autoFocus = ref(true)
</script>

<template>
  <p>
    <label><input v-model="autoFocus" type="checkbox"> autoFocus</label>
    Tab goes into the open dropdown, another one or Escape closes it and gives focus back.
  </p>
  <div style="display: flex; gap: 160px; padding: 40px">
    <Dropdown :trigger="['click']" :auto-focus="autoFocus">
      <button type="button" class="target">
        component as overlay
      </button>
      <template #overlay>
        <Options :items="['one', 'two']" />
      </template>
    </Dropdown>
    <Dropdown :trigger="['click']" :auto-focus="autoFocus">
      <button type="button">
        element as overlay
      </button>
      <template #overlay>
        <div tabindex="-1" style="padding: 8px; background: white; border: 1px solid #ccc">
          <a href="#" @click.prevent>a link</a>
        </div>
      </template>
    </Dropdown>
  </div>
</template>
