<script setup lang="ts">
import type { Key } from '../src/interface'
import { reactive } from 'vue'
import Tree from '../src'
import { generateData } from './utils/dataUtil'
import './assets/index.less'
import './draggable.less'

const state = reactive({
  gData: generateData(2, 2, 2),
  autoExpandParent: true,
  expandedKeys: [
    '0-0-key',
    '0-0-0-key',
    '0-0-0-0-key',
    '0-0-0-1-key',
    '0-0-1-key',
    '0-0-1-0-key',
    '0-0-1-1-key',
    '0-1-key',
    '0-1-0-key',
    '0-1-0-0-key',
    '0-1-0-1-key',
    '0-1-1-key',
    '0-1-1-0-key',
    '0-1-1-1-key',
  ] as Key[],
})

function onDrop(info: any) {
  console.log('drop', info)
  const dropKey = info.node.key
  const dragKey = info.dragNode.key
  const dropPos = String(info.node.pos).split('-')
  const dropPosition = info.dropPosition - Number(dropPos[dropPos.length - 1])

  const loop = (data: any[], key: Key, callback: (item: any, index: number, arr: any[]) => void) => {
    data.forEach((item, index, arr) => {
      if (item.key === key) {
        callback(item, index, arr)
        return
      }
      if (item.children) {
        loop(item.children, key, callback)
      }
    })
  }

  const data = [...state.gData]

  let dragObj: any
  loop(data, dragKey, (item, index, arr) => {
    arr.splice(index, 1)
    dragObj = item
  })

  if (dropPosition === 0) {
    loop(data, dropKey, (item) => {
      item.children = item.children || []
      item.children.unshift(dragObj)
    })
  }
  else {
    let ar: any[] = []
    let i = 0
    loop(data, dropKey, (_item, index, arr) => {
      ar = arr
      i = index
    })
    if (dropPosition === -1) {
      ar.splice(i, 0, dragObj)
    }
    else {
      ar.splice(i + 1, 0, dragObj)
    }
  }

  state.gData = data
}

function onExpand(expandedKeys: Key[]) {
  console.log('onExpand', expandedKeys)
  state.expandedKeys = expandedKeys
  state.autoExpandParent = false
}
</script>

<template>
  <div class="draggable-demo">
    <h2>draggable</h2>
    <p>drag a node into another node</p>
    <div :style="{ border: '1px solid red', padding: '8px' }">
      <Tree
        prefix-cls="vc-tree"
        :expanded-keys="state.expandedKeys"
        :auto-expand-parent="state.autoExpandParent"
        :draggable="{ icon: '↕️' }"
        :tree-data="state.gData"
        :height="200"
        :item-height="24"
        :virtual="false"
        @expand="onExpand"
        @drop="onDrop"
      />
      <div draggable="true">
        This element is draggable, but it cannot be dragged into tree.
      </div>
    </div>
  </div>
</template>
