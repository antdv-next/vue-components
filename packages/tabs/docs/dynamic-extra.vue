<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { computed, ref } from 'vue'
import Tabs from '../src/index'
import ExtraText from './parts/ExtraText.vue'

const items = Array.from({ length: 50 }).map((_, i) => ({
  key: String(i),
  label: `Tab ${i}`,
  children: `Content of ${i}`,
}))

const key = ref('0')

const extra = computed(() => (key.value === '0' ? () => createNode(ExtraText) : null))
</script>

<template>
  <div :style="{ maxWidth: '550px' }">
    <Tabs
      :active-key="key"
      :on-change="curKey => (key = curKey)"
      :tab-bar-extra-content="extra"
      default-active-key="8"
      :items="items"
    />
  </div>
</template>

<style src="../assets/index.less" lang="less"></style>
