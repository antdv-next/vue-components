<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import Cascader from '../src'
import { getOptions } from './parts/options'
import './assets/index.less'

const options = getOptions()
const value = ref<string[]>(['city20', 'district25'])
const disabled = ref(false)
const hover = ref(false)
const changeOnSelect = ref(false)
const rtl = ref(false)
const cascader = useTemplateRef<any>('cascader')
</script>

<template>
  <button type="button" @click="disabled = !disabled">
    disabled: {{ disabled }}
  </button>
  <button type="button" @click="hover = !hover">
    hover: {{ hover }}
  </button>
  <button type="button" @click="changeOnSelect = !changeOnSelect">
    changeOnSelect: {{ changeOnSelect }}
  </button>
  <button type="button" @click="rtl = !rtl">
    rtl: {{ rtl }}
  </button>
  <button type="button" @click="cascader.focus()">
    focus
  </button>
  <p>
    <Cascader
      ref="cascader"
      :value="value"
      :options="options"
      :disabled="disabled"
      :expand-trigger="hover ? 'hover' : 'click'"
      :change-on-select="changeOnSelect"
      :direction="rtl ? 'rtl' : 'ltr'"
      :popup-menu-column-style="{ minWidth: '140px' }"
      placeholder="Pick one"
      allow-clear
      :style="{ width: '320px' }"
      @change="(next: any) => value = next"
    />
  </p>
  <p>value: {{ value }}</p>
</template>
