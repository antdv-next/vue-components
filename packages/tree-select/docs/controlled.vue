<script setup lang="ts">
import type { Key } from '@v-c/util/dist/type'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import TreeSelect from '../src'
import TextSpan from './parts/TextSpan.vue'
import './assets/index.less'

const treeData = [
  {
    value: '000',
    title: 'parent 1',
    key: '000',
    children: [
      {
        value: '0-1-0',
        title: 'parent 1-0',
        key: '0-1-0',
        children: [
          { value: 'random', title: 'my leaf', key: 'random' },
          { value: 'random1', title: 'your leaf', key: 'random1', disabled: true },
        ],
      },
      {
        value: '0-1-1',
        title: 'parent 1-1',
        key: '0-1-1',
        children: [
          {
            value: 'random3',
            title: () => createNode(TextSpan, () => ({ text: 'sss', style: { color: 'red' } })),
            key: 'random3',
          },
          {
            value: '0-1-1-1',
            title: 'same txtle',
            key: '0-1-1-1',
            children: [
              {
                value: '0-1-1-1-0',
                title: 'same titlexd',
                key: '0-1-1-1-0',
                style: { color: 'red', background: 'green' },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    value: '0-2',
    title: 'same title',
    key: '0-2',
    children: [
      { value: '0-2-0', title: '2same title', key: '0-2-0' },
    ],
  },
  { value: '0-3', title: 'same title', key: '0-3' },
]

const treeExpandedKeys = ref<Key[]>([])

function onTreeExpand(keys: Key[]) {
  treeExpandedKeys.value = keys
}

function setTreeExpandedKeys() {
  treeExpandedKeys.value = ['000', '0-1-0']
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>Controlled treeExpandedKeys</h2>
    <TreeSelect
      :style="{ width: '200px' }"
      :tree-data="treeData"
      :tree-expanded-keys="treeExpandedKeys"
      @tree-expand="onTreeExpand"
    />

    <button type="button" :style="{ marginTop: '10px' }" @click="setTreeExpandedKeys">
      Set treeExpandedKeys
    </button>
  </div>
</template>
