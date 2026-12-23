<script setup lang="ts">
import type { CSSMotionProps } from '@v-c/util/dist/utils/transition'
import type { Key } from '../src'
import { reactive } from 'vue'
import Tree from '../src'
import { gData } from './utils/dataUtil'
import './assets/index.less'
import './animation.less'

const motion: CSSMotionProps = {
  name: 'node-motion',
  appear: false,
  onBeforeEnter(el) {
    const _el = el as HTMLElement
    if (_el) {
      _el.style.height = '0px'
    }
  },
  onEnter(el) {
    const _el = el as HTMLElement
    if (_el) {
      _el.style.height = `${_el.scrollHeight}px`
    }
  },
  onBeforeLeave(el) {
    const _el = el as HTMLElement
    if (_el) {
      _el.style.height = `${_el.offsetHeight}px`
    }
  },
  onAfterLeave(el) {
    const _el = el as HTMLElement
    if (_el) {
      _el.style.height = ''
    }
  },
}

const state = reactive({
  gData: [...gData],
  autoExpandParent: true,
  expandedKeys: ['0-0-key', '0-0-0-key', '0-0-0-0-key'] as Key[],
})

function onDragEnter({ expandedKeys }: any) {
  console.log('enter', expandedKeys)
  state.expandedKeys = expandedKeys
}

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

  if (!info.dropToGap) {
    loop(data, dropKey, (item) => {
      item.children = item.children || []
      item.children.push(dragObj)
    })
  }
  else if (
    (info.node.children || []).length > 0
    && info.node.expanded
    && dropPosition === 1
  ) {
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
  <div class="draggable-demo" :style="{ padding: '0 20px' }">
    <h2>animation draggable</h2>
    <p>drag a node into another node</p>
    <Tree
      prefix-cls="vc-tree"
      :expanded-keys="state.expandedKeys"
      :auto-expand-parent="state.autoExpandParent"
      draggable
      :tree-data="state.gData"
      :motion="motion"
      @expand="onExpand"
      @drag-enter="onDragEnter"
      @drop="onDrop"
    />
  </div>
</template>
