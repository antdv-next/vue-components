<script setup lang="ts">
import type { Key } from '../src/interface'
import type { DemoDataNode } from './utils/dataUtil'
import { reactive } from 'vue'
import Tree from '../src'
import BigDataGenerator from './BigDataGenerator.vue'
import './assets/index.less'

const state = reactive({
  gData: [] as DemoDataNode[],
  expandedKeys: ['0-0-0-key'] as Key[],
  checkedKeys: ['0-0-0-key'] as Key[],
  checkedKeysStrict: ['0-0-0-key'] as any,
  selectedKeys: [] as Key[],
})

function onGen(data: DemoDataNode[]) {
  state.gData = data
  state.expandedKeys = ['0-0-0-key']
  state.checkedKeys = ['0-0-0-key']
  state.checkedKeysStrict = ['0-0-0-key']
  state.selectedKeys = []
}

function onCheck(checkedKeys: any) {
  state.checkedKeys = checkedKeys
}

function onCheckStrictly(checkedKeys1: any) {
  console.log(checkedKeys1)
  state.checkedKeysStrict = checkedKeys1
}

function onSelect(selectedKeys: Key[], info: any) {
  console.log('onSelect', selectedKeys, info)
  state.selectedKeys = selectedKeys
}
</script>

<template>
  <div :style="{ padding: '0 20px' }">
    <BigDataGenerator @gen="onGen" />
    <div :style="{ border: '1px solid red', width: '700px', padding: '10px' }">
      <h5 :style="{ margin: '10px' }">
        大数据量下优化建议：
      </h5>
      初始展开的节点少，向dom中插入节点就会少，速度更快。
      <br>
      treeNodes 总数据量尽量少变化，缓存并复用计算出的 treeNodes。
      <br>
    </div>

    <div v-if="state.gData.length" :style="{ display: 'flex', gap: '20px' }">
      <div :style="{ marginRight: '20px' }">
        <h3>normal check</h3>
        <Tree
          prefix-cls="vc-tree"
          checkable
          :default-expanded-keys="state.expandedKeys"
          :checked-keys="state.checkedKeys"
          :selected-keys="state.selectedKeys"
          :tree-data="state.gData"
          @check="onCheck"
          @select="onSelect"
        />
      </div>
      <div>
        <h3>checkStrictly</h3>
        <Tree
          prefix-cls="vc-tree"
          checkable
          check-strictly
          :default-expanded-keys="state.expandedKeys"
          :checked-keys="state.checkedKeysStrict"
          :selected-keys="state.selectedKeys"
          :tree-data="state.gData"
          @check="onCheckStrictly"
          @select="onSelect"
        />
      </div>
    </div>
  </div>
</template>
