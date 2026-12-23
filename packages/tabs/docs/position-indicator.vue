<script setup lang="ts">
import type { TabsProps } from '../src'
import { computed, ref } from 'vue'
import Tabs from '../src'
import '../assets/index.less'

const positions = ['top', 'right', 'bottom', 'left'] as const
const position = ref<typeof positions[number]>('top')
const rtl = ref(false)
const small = ref(false)
const align = ref<'start' | 'center' | 'end'>('center')
const activeKey = ref('2')

const items = Array.from({ length: 12 }, (_, i) => ({
  key: `${i}`,
  label: `Tab ${i}`,
  children: `Content ${i}`,
  disabled: i === 3,
}))
const indicator = computed<TabsProps['indicator']>(() => ({
  size: small.value ? origin => origin / 2 : undefined,
  align: align.value,
}))
</script>

<template>
  <p>
    <button v-for="item in positions" :key="item" type="button" :class="`to-${item}`" @click="position = item">
      {{ item }}
    </button>
    <label><input v-model="rtl" class="rtl" type="checkbox"> rtl</label>
    <label><input v-model="small" class="small" type="checkbox"> small indicator</label>
    <select v-model="align">
      <option>start</option>
      <option>center</option>
      <option>end</option>
    </select>
    <button type="button" class="last" @click="activeKey = '11'">
      last tab
    </button>
  </p>
  <div style="width: 420px; height: 220px">
    <Tabs
      :items="items"
      :tab-position="position"
      :direction="rtl ? 'rtl' : 'ltr'"
      :indicator="indicator"
      :active-key="activeKey"
      :tab-bar-gutter="8"
      :style="{ height: '200px' }"
      :on-change="(key: string) => activeKey = key"
    />
  </div>
</template>
