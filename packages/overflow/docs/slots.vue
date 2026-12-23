<script setup lang="ts">
import { computed, ref } from 'vue'
import Overflow from '../src'

const count = ref(8)
const width = ref(420)
const mode = ref<'responsive' | 'number' | 'none'>('responsive')
const prefix = ref(true)
const suffix = ref(true)
const visible = ref<number>()

const data = computed(() => Array.from({ length: count.value }, (_, index) => ({ value: index, label: `Label ${index}` })))
const maxCount = computed(() => ({ responsive: 'responsive' as const, number: 3, none: undefined })[mode.value])
</script>

<template>
  <p>
    <label>items <input v-model.number="count" class="count" type="number" min="0" max="50"></label>
    <label>width <input v-model.number="width" class="width" type="range" min="60" max="800"> {{ width }}px</label>
    <select v-model="mode">
      <option>responsive</option>
      <option>number</option>
      <option>none</option>
    </select>
    <label><input v-model="prefix" type="checkbox"> prefix</label>
    <label><input v-model="suffix" type="checkbox"> suffix</label>
  </p>
  <div class="box" :style="{ width: `${width}px` }">
    <Overflow :data="data" item-key="value" :max-count="maxCount" @visible-change="visible = $event">
      <template v-if="prefix" #prefix>
        <div class="cell green">
          Prefix
        </div>
      </template>
      <template #item="{ item, index }">
        <div class="cell" :title="String(index)">
          {{ item.label }}
        </div>
      </template>
      <template #rest="{ omittedItems }">
        <div class="cell">
          + {{ omittedItems.length }}
        </div>
      </template>
      <template v-if="suffix" #suffix>
        <div class="cell green">
          Suffix
        </div>
      </template>
    </Overflow>
  </div>
  <p>last visible index: <span class="visible">{{ visible }}</span></p>
</template>

<style scoped>
.box {
  padding: 8px;
  border: 1px solid #999;
}

.cell {
  margin: 0 16px 0 8px;
  padding: 4px 8px;
  background: rgb(255 0 0 / 20%);
}

.green {
  background: rgb(0 255 0 / 30%);
}
</style>
