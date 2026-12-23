<script setup lang="ts">
import { ref } from 'vue'
import Dialog from '../src'
import Counter from './parts/Counter.vue'
import './assets/index.less'

const open = ref(false)
const forceRender = ref(false)
const destroyOnHidden = ref(false)
const log = ref<string[]>([])
</script>

<template>
  <label><input v-model="forceRender" type="checkbox"> forceRender</label>
  <label><input v-model="destroyOnHidden" type="checkbox"> destroyOnHidden</label>
  <button type="button" class="open" @click="open = true">
    open
  </button>
  <pre class="log">{{ log.join('\n') }}</pre>
  <Dialog
    :visible="open"
    animation="zoom"
    mask-animation="fade"
    title="Keeps the count unless it is destroyed"
    :force-render="forceRender"
    :destroy-on-hidden="destroyOnHidden"
    :after-open-change="(value: boolean) => log.push(`afterOpenChange ${value}`)"
    :after-close="() => log.push('afterClose')"
    @close="open = false"
  >
    <Counter />
  </Dialog>
</template>
