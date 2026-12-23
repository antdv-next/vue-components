<script setup lang="ts">
import type { Key } from '../src/interface'
import { onBeforeUnmount, reactive, ref } from 'vue'
import Tree from '../src'
import './assets/index.less'
import './contextmenu.less'

const contextmenuTreeData = [
  {
    key: '0-1',
    title: 'parent 1',
    children: [
      {
        key: '0-1-1',
        title: 'parent 1-0',
        children: [
          { key: 'l0', title: 'leaf0', isLeaf: true },
          { key: 'l1', title: 'leaf1', isLeaf: true },
          { key: 'l2', title: 'leaf2', isLeaf: true },
        ],
      },
      {
        key: '1-1',
        title: 'parent 1-1',
        children: [{ key: 'l11', title: 'leaf', isLeaf: true }],
      },
    ],
  },
]

const hoverTreeData = [
  {
    key: '0-1',
    title: 'parent 1',
    children: [
      {
        key: '0-1-1',
        title: 'parent 1-0',
        children: [
          { key: '100', title: 'leaf', isLeaf: true },
          { key: '101', title: 'leaf' },
        ],
      },
      {
        key: '11',
        title: 'parent 1-1',
        children: [{ key: '110', title: 'leaf' }],
      },
    ],
  },
]

const state = reactive({
  selectedKeys: ['0-1', '0-1-1'] as Key[],
  menuVisible: false,
  menuX: 0,
  menuY: 0,
  menuTitle: '',
})

function onSelect(selectedKeys: Key[]) {
  state.selectedKeys = selectedKeys
}

function onRightClick(info: any) {
  console.log('right click', info)
  state.selectedKeys = [info.node.key]
  state.menuVisible = true
  state.menuX = (info.event as MouseEvent).pageX
  state.menuY = (info.event as MouseEvent).pageY
  state.menuTitle = String(info.node.title ?? info.node.key)
}

function hide() {
  state.menuVisible = false
}

window.addEventListener('click', hide)
onBeforeUnmount(() => {
  window.removeEventListener('click', hide)
})

const hoverTip = reactive({
  visible: false,
  x: 0,
  y: 0,
  title: '',
})
const hoverTimer = ref<number>()

function onMouseEnter(info: any) {
  window.clearTimeout(hoverTimer.value)
  hoverTip.visible = true
  hoverTip.x = (info.event as MouseEvent).pageX + 12
  hoverTip.y = (info.event as MouseEvent).pageY + 12
  hoverTip.title = String(info.node.title ?? info.node.key)
}

function onMouseLeave() {
  hoverTimer.value = window.setTimeout(() => {
    hoverTip.visible = false
  }, 100)
}

function onAction() {
  alert(`Clicked: ${state.menuTitle}`)
  hide()
}
</script>

<template>
  <div :style="{ padding: '0 20px' }">
    <h2>right click contextmenu</h2>
    <Tree
      prefix-cls="vc-tree"
      :selected-keys="state.selectedKeys"
      multiple
      default-expand-all
      show-line
      :show-icon="false"
      :tree-data="contextmenuTreeData"
      @right-click="onRightClick"
      @select="onSelect"
    />

    <h2>hover popup</h2>
    <Tree
      prefix-cls="vc-tree"
      multiple
      default-expand-all
      show-line
      :tree-data="hoverTreeData"
      @mouse-enter="onMouseEnter"
      @mouse-leave="onMouseLeave"
      @select="onSelect"
    />

    <Teleport to="body">
      <div
        v-if="state.menuVisible"
        class="vc-tree-contextmenu"
        :style="{ left: `${state.menuX}px`, top: `${state.menuY}px` }"
      >
        <div :style="{ fontWeight: 600 }">
          {{ state.menuTitle }}
        </div>
        <div :style="{ marginTop: '8px', display: 'flex', gap: '8px' }">
          <button type="button" @click.stop="onAction">
            Action
          </button>
          <button type="button" @click.stop="hide">
            Close
          </button>
        </div>
      </div>

      <div
        v-if="hoverTip.visible"
        class="vc-tree-contextmenu"
        :style="{ left: `${hoverTip.x}px`, top: `${hoverTip.y}px`, padding: '6px 8px' }"
      >
        {{ hoverTip.title }}
      </div>
    </Teleport>
  </div>
</template>
