<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import Tour from '../src'
import './assets/basic.less'

const create = ref<HTMLElement>()
const remove = ref<HTMLElement>()
const far = ref<HTMLElement>()

const state = reactive({ open: false, animated: true, mask: true, keyboard: true, closable: true, disabledInteraction: false })
const log = ref<string[]>([])

const steps = computed(() => [
  { title: 'Create', description: 'A target', target: () => create.value },
  { title: 'Delete', description: 'With a mask of its own', target: () => remove.value, mask: { color: 'rgba(80, 0, 0, 0.5)' }, style: { color: 'red' } },
  { title: 'Far away', description: 'It is scrolled into view', target: () => far.value },
  { title: 'In the center', description: 'Without a target' },
])
</script>

<template>
  <p>
    <button type="button" class="open" @click="state.open = true">
      start
    </button>
    <label v-for="name in (['animated', 'mask', 'keyboard', 'closable', 'disabledInteraction'] as const)" :key="name">
      <input v-model="state[name]" type="checkbox"> {{ name }}
    </label>
  </p>
  <div style="display: flex; gap: 200px; padding: 40px">
    <button ref="create" type="button" class="ant-target" @click="log.push('create')">
      Create
    </button>
    <button ref="remove" type="button" class="ant-target" @click="log.push('delete')">
      Delete
    </button>
  </div>
  <p>{{ log.slice(-4).join(', ') }}</p>
  <div style="height: 1200px" />
  <button ref="far" type="button" class="ant-target">
    far away
  </button>
  <Tour
    :steps="steps"
    :open="state.open"
    :animated="state.animated"
    :mask="state.mask"
    :keyboard="state.keyboard"
    :closable="state.closable"
    :disabled-interaction="state.disabledInteraction"
    :on-change="current => log.push(`step ${current}`)"
    :on-close="current => { state.open = false; log.push(`close ${current}`) }"
    :on-finish="() => log.push('finish')"
  />
</template>
