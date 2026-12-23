<script setup lang="ts">
import { ref } from 'vue'
import Tour from '../src'
import './assets/basic.less'

const target = ref<HTMLElement>()
const open = ref(false)
const current = ref(0)
const notes = ref('')
const steps = ['one', 'two', 'three'].map(title => ({ title, target: () => target.value }))
</script>

<template>
  <p>
    <button type="button" class="open" @click="open = true">
      open
    </button>
    step {{ current }}
  </p>
  <div style="padding: 40px 200px">
    <button ref="target" type="button" class="ant-target">
      target
    </button>
  </div>
  <Tour :steps="steps" :open="open" :current="current" :on-change="value => current = value" :on-close="() => open = false">
    <template #panel="panel">
      <div style="padding: 12px; background: white; border: 1px solid #ccc">
        <b>{{ panel.title }}</b> ({{ panel.current! + 1 }} of {{ panel.total }})
        <p><input v-model="notes" placeholder="kept from step to step"></p>
        <button type="button" :disabled="!panel.current" @click="panel.onPrev?.()">
          back
        </button>
        <button type="button" @click="panel.current! + 1 < panel.total! ? panel.onNext?.() : panel.onFinish?.()">
          go on
        </button>
      </div>
    </template>
  </Tour>
</template>
