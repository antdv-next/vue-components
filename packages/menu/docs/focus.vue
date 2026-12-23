<script setup lang="ts">
import type { MenuRef } from '../src'
import { ref } from 'vue'
import Menu from '../src'
import items from './parts/items'

const menu = ref<MenuRef>()
const activeKey = ref<string>()
</script>

<template>
  <p>
    <button @click="menu?.focus()">
      Focus the menu
    </button>
    <button @click="activeKey = 'help'">
      Activate Help
    </button>
    Arrow keys, Home, End, Enter and Escape work in it.
  </p>
  <Menu ref="menu" mode="vertical" :items="items" :active-key="activeKey" />
</template>
