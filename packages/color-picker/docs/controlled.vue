<script setup lang="ts">
import type { Color } from '../src'
import { ref } from 'vue'
import ColorPicker from '../src'

const value = ref<string>()
const disabled = ref(false)
const disabledAlpha = ref(false)
const chinese = ref(false)
const log = ref<string[]>([])
const locale = { picker: '颜色选择器', hue: '色相', alpha: '透明度', saturation: '饱和度', brightness: '亮度' }

function add(name: string, color: any, info?: any) {
  const line = `${name}: ${(color as Color).toHexString()}${info ? ` (${info.type} ${Math.round(info.value)})` : ''}`
  log.value = [line, ...log.value].slice(0, 6)
}
</script>

<template>
  <div style="display: flex; gap: 24px;">
    <div style="width: 260px;">
      <ColorPicker
        :value="value"
        :disabled="disabled"
        :disabled-alpha="disabledAlpha"
        :locale="chinese ? locale : undefined"
        @change="(color, info) => add('change', color, info)"
        @change-complete="(color, info) => add('changeComplete', color, info)"
      />
    </div>
    <div style="display: flex; flex-direction: column; gap: 8px; align-items: flex-start;">
      <button type="button" @click="value = '#f5222d'">
        value = #f5222d
      </button>
      <button type="button" @click="value = 'hsba(300, 80%, 90%, 0.5)'">
        value = hsba(300, 80%, 90%, 0.5)
      </button>
      <button type="button" @click="value = undefined">
        value = undefined
      </button>
      <label><input v-model="disabled" type="checkbox"> disabled</label>
      <label><input v-model="disabledAlpha" type="checkbox"> disabledAlpha</label>
      <label><input v-model="chinese" type="checkbox"> locale</label>
      <pre style="margin: 0;">{{ log.join('\n') }}</pre>
    </div>
  </div>
</template>
