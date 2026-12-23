<script setup lang="ts">
import { ref } from 'vue'
import Overflow from '../src'

const Item = Overflow.Item
const width = ref(360)
const data = ref(Array.from({ length: 6 }, (_, index) => ({ key: `item-${index}`, label: `Menu ${index}` })))
const active = ref('item-1')
</script>

<template>
  <p>
    <label>width <input v-model.number="width" type="range" min="60" max="800"> {{ width }}px</label>
    <button @click="data = data.slice(1)">
      remove the first
    </button>
    <button @click="data = [...data].reverse()">
      reverse
    </button>
  </p>
  <div :style="{ width: `${width}px`, border: '1px solid #999' }">
    <Overflow component="ul" role="menu" style="margin: 0; padding: 0; list-style: none" :data="data" item-key="key" max-count="responsive">
      <template #rawItem="{ item }">
        <Item
          component="li"
          role="menuitem"
          class="menu-item"
          style="padding: 4px 12px; cursor: pointer"
          :style="{ fontWeight: active === item.key ? 'bold' : undefined }"
          @click="active = item.key"
        >
          {{ item.label }} <input size="2" :aria-label="`note of ${item.label}`" @click.stop>
        </Item>
      </template>
      <template #rawRest="{ omittedItems }">
        <Item component="li" class="menu-rest" style="padding: 4px 12px">
          ... {{ omittedItems.length }}
        </Item>
      </template>
    </Overflow>
  </div>
</template>
