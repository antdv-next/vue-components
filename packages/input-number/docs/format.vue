<script setup lang="ts">
import { ref } from 'vue'
import InputNumber from '../src'

const value = ref<any>(1000)
const money = (text: any) => `$ ${text}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
const parseMoney = (text = '') => text.replace(/\$\s?|(,*)/g, '')
const percent = (text: any) => `${text}%`
const parsePercent = (text = '') => text.replace('%', '')
const cut = (text: any) => String(text).slice(0, 3)
</script>

<template>
  <p><InputNumber v-model:value="value" :formatter="money" :parser="parseMoney" style="width: 120px" /> {{ value }}</p>
  <p><InputNumber :default-value="100" :formatter="percent" :parser="parsePercent" /></p>
  <p>Three characters at most: <InputNumber :default-value="123" :formatter="cut" /></p>
</template>
