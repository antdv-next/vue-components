<script setup lang="ts">
import type { MenuProps } from '../src'
import { ref } from 'vue'
import Menu from '../src'
import items from './parts/items'
import motions from './parts/motion'

const mode = ref<MenuProps['mode']>('inline')
const inlineCollapsed = ref(false)
const trigger = ref<MenuProps['triggerSubMenuAction']>('hover')
const openKeys = ref<string[]>(['files'])
const selectedKeys = ref<string[]>([])
</script>

<template>
  <p>
    <select v-model="mode" aria-label="mode">
      <option>inline</option>
      <option>vertical</option>
      <option>horizontal</option>
    </select>
    <select v-model="trigger" aria-label="trigger">
      <option>hover</option>
      <option>click</option>
    </select>
    <label><input v-model="inlineCollapsed" type="checkbox"> inlineCollapsed</label>
    <output>open: {{ openKeys }}, selected: {{ selectedKeys }}</output>
  </p>
  <Menu
    :items="items"
    :mode="mode"
    :inline-collapsed="inlineCollapsed"
    :trigger-sub-menu-action="trigger"
    :open-keys="openKeys"
    :selected-keys="selectedKeys"
    :default-motions="motions"
    @open-change="keys => openKeys = keys"
    @select="info => selectedKeys = info.selectedKeys"
  />
</template>
