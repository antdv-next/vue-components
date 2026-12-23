<script setup lang="ts">
import { computed, ref } from 'vue'
import Tabs from '../src'
import '../assets/index.less'
import './animated.less'

const destroyOnHidden = ref(false)
const forceRender = ref(false)
const log = ref<string[]>([])

const items = computed(() => ['Light', 'Bamboo', 'Cute'].map((label, i) => ({
  key: label,
  label,
  children: `${label}!`,
  forceRender: forceRender.value,
  style: { height: `${200 - i * 50}px`, background: ['mistyrose', 'honeydew', 'aliceblue'][i] },
})))
const motion = {
  name: 'switch',
  appear: false,
  onBeforeEnter: () => log.value.push('enter'),
  onAfterEnter: () => log.value.push('entered'),
  onBeforeLeave: () => log.value.push('leave'),
  onAfterLeave: () => log.value.push('left'),
}
</script>

<template>
  <p>
    <label><input v-model="destroyOnHidden" class="destroy" type="checkbox"> destroyOnHidden</label>
    <label><input v-model="forceRender" class="force" type="checkbox"> forceRender</label>
  </p>
  <div style="max-width: 420px">
    <Tabs :items="items" :destroy-on-hidden="destroyOnHidden" :animated="{ inkBar: true, tabPane: true, tabPaneMotion: motion }" />
  </div>
  <p class="log">
    {{ log.join(' ') }}
  </p>
</template>
