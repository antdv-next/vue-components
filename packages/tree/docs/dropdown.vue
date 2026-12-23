<script setup lang="ts">
import type { ActionType } from '@v-c/trigger'
import type { Key } from '../src'
import Trigger from '@v-c/trigger'
import { computed, reactive, ref } from 'vue'
import Tree from '../src'
import { gData } from './utils/dataUtil'
import './assets/index.less'
import './dropdown.less'

const builtinPlacements = {
  topLeft: {
    points: ['bl', 'tl'],
    overflow: { adjustX: 1, adjustY: 1 },
    offset: [0, -3],
    targetOffset: [0, 0],
  },
  bottomLeft: {
    points: ['tl', 'bl'],
    overflow: { adjustX: 1, adjustY: 1 },
    offset: [0, 3],
    targetOffset: [0, 0],
  },
}

const state = reactive({
  visible: false,
  inputValue: '',
  sel: '',
  expandedKeys: [] as Key[],
  autoExpandParent: true,
})

const filterKeys = ref<Key[] | null>(null)

const triggerActions = computed<ActionType[]>(() => ['click'])

function onChange(event: Event) {
  state.inputValue = (event.target as HTMLInputElement).value
  if (!state.inputValue) {
    filterKeys.value = null
    return
  }

  const expandedSet = new Set<Key>()
  const dig = (list: any[], parentKeys: Key[] = []): boolean => {
    let hasMatch = false
    list.forEach((item) => {
      const key = item.key as Key
      const matched = filterFn(String(key))
      let childMatch = false
      if (item.children?.length) {
        childMatch = dig(item.children, parentKeys.concat([key]))
      }

      if (matched || childMatch) {
        parentKeys.forEach(parentKey => expandedSet.add(parentKey))
        if (item.children?.length) {
          expandedSet.add(key)
        }
        hasMatch = true
      }
    })
    return hasMatch
  }

  dig(gData)
  filterKeys.value = Array.from(expandedSet)
}

function filterFn(key: string) {
  return !!(state.inputValue && key.includes(state.inputValue))
}

const filterTreeNode = (treeNode: any) => filterFn(String(treeNode.key))

function onExpand(expandedKeys: Key[]) {
  filterKeys.value = null
  console.log('onExpand', expandedKeys)
  state.expandedKeys = expandedKeys
  state.autoExpandParent = false
}

function onSelect(_selectedKeys: Key[], info: any) {
  console.log('selected:', info)
  state.visible = false
  state.sel = String(info.node.title ?? info.node.key)
}

const calcExpandedKeys = computed(() => {
  if (filterKeys.value) {
    return filterKeys.value
  }
  return state.expandedKeys
})

const calcAutoExpandParent = computed(() => (filterKeys.value ? true : state.autoExpandParent))
</script>

<template>
  <div :style="{ padding: '10px 30px' }">
    <h3>tree in dropdown</h3>
    <Trigger
      prefix-cls="demo-dropdown-tree"
      popup-class-name=""
      :popup-style="{}"
      :builtin-placements="builtinPlacements"
      :action="triggerActions"
      popup-placement="bottomLeft"
      :popup-visible="state.visible"
      @open-change="visible => state.visible = visible"
    >
      <div class="demo-dropdown-trigger" tabindex="0" role="button">
        {{ state.sel || 'Click to select' }}
      </div>
      <template #popup>
        <div>
          <input placeholder="请筛选 key" :value="state.inputValue" @input="onChange">
          <div :style="{ marginTop: '8px' }">
            <Tree
              prefix-cls="vc-tree"
              :expanded-keys="calcExpandedKeys"
              :auto-expand-parent="calcAutoExpandParent"
              :filter-tree-node="filterTreeNode"
              :tree-data="gData"
              @expand="onExpand"
              @select="onSelect"
            />
          </div>
        </div>
      </template>
    </Trigger>
  </div>
</template>
