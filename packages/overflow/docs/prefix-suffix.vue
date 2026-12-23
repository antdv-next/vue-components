<script setup lang="ts">
import type { CSSProperties } from 'vue'
import { computed, ref } from 'vue'
import Overflow from '../src'
import DemoPrefix from './parts/DemoPrefix.vue'
import DemoSuffix from './parts/DemoSuffix.vue'
import './assets/index.less'
import './assets/common.less'

interface ItemType {
  value: string | number
  label: string
}

function createData(count: number): ItemType[] {
  const data: ItemType[] = Array.from({ length: count }, (_, index) => ({
    value: index,
    label: `Item ${index + 1}`,
  }))

  return data
}

const itemStyle: CSSProperties = {
  margin: '0 4px',
  padding: '6px 12px',
  background: '#f0f0f0',
  border: '1px solid #d9d9d9',
  borderRadius: '4px',
}

const restStyle: CSSProperties = {
  margin: '0 4px',
  padding: '6px 12px',
  background: '#fff2e8',
  border: '1px solid #ffbb96',
  borderRadius: '4px',
  color: '#d46b08',
}

const itemCount = ref(8)
const prefixType = ref<'none' | 'text' | 'icon' | 'complex'>('text')
const suffixType = ref<'none' | 'text' | 'button'>('none')

const data = computed(() => createData(itemCount.value))
</script>

<template>
  <div style="padding: 32px">
    <h2>Prefix Demo</h2>

    <div style="margin-bottom: 16px">
      <label style="margin-right: 8px">Items Count:</label>
      <select v-model="itemCount" style="margin-right: 16px; padding: 2px 4px">
        <option v-for="count in [3, 5, 8, 12, 20]" :key="count" :value="count">
          {{ count }}
        </option>
      </select>

      <label style="margin-right: 8px">Prefix:</label>
      <select v-model="prefixType" style="margin-right: 16px; padding: 2px 4px">
        <option value="none">
          None
        </option>
        <option value="text">
          Text
        </option>
        <option value="icon">
          Icon
        </option>
        <option value="complex">
          Complex
        </option>
      </select>

      <label style="margin-right: 8px">Suffix:</label>
      <select v-model="suffixType" style="padding: 2px 4px">
        <option value="none">
          None
        </option>
        <option value="text">
          Text
        </option>
        <option value="button">
          Button
        </option>
      </select>
    </div>

    <div style="border: 2px solid #1890ff; padding: 16px; border-radius: 8px; background: #fafafa">
      <h3 style="margin: 0 0 16px 0; color: #1890ff">
        Responsive Mode:
      </h3>
      <div style="border: 1px dashed #d9d9d9; padding: 12px; max-width: 500px; background: white; border-radius: 4px">
        <Overflow :data="data" max-count="responsive">
          <template v-if="prefixType !== 'none'" #prefix>
            <DemoPrefix :type="prefixType" />
          </template>
          <template #item="{ item }">
            <div :style="itemStyle">
              {{ item.label }}
            </div>
          </template>
          <template #rest="{ omittedItems }">
            <div :style="restStyle">
              +{{ omittedItems.length }} more
            </div>
          </template>
          <template v-if="suffixType !== 'none'" #suffix>
            <DemoSuffix :type="suffixType" />
          </template>
        </Overflow>
      </div>
    </div>

    <div style="border: 2px solid #52c41a; padding: 16px; border-radius: 8px; background: #fafafa; margin-top: 24px">
      <h3 style="margin: 0 0 16px 0; color: #52c41a">
        Fixed MaxCount (5):
      </h3>
      <div style="border: 1px dashed #d9d9d9; padding: 12px; background: white; border-radius: 4px">
        <Overflow :data="data" :max-count="5">
          <template v-if="prefixType !== 'none'" #prefix>
            <DemoPrefix :type="prefixType" />
          </template>
          <template #item="{ item }">
            <div :style="itemStyle">
              {{ item.label }}
            </div>
          </template>
          <template #rest="{ omittedItems }">
            <div :style="restStyle">
              +{{ omittedItems.length }} more
            </div>
          </template>
          <template v-if="suffixType !== 'none'" #suffix>
            <DemoSuffix :type="suffixType" />
          </template>
        </Overflow>
      </div>
    </div>
  </div>
</template>
