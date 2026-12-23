<script setup lang="ts">
import type { MenuProps } from '../../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Menu from '../../src'
import Title from './Title.vue'

defineProps<{
  mode?: MenuProps['mode']
  defaultMotions?: MenuProps['defaultMotions']
  motion?: MenuProps['motion']
  triggerSubMenuAction?: MenuProps['triggerSubMenuAction']
  updateChildrenAndOverflowedIndicator?: boolean
  defaultOpenKeys?: string[]
}>()

function handleClick(info: any) {
  console.log(`clicked ${info.key}`)
  console.log(info)
}

function onOpenChange(value: any) {
  console.log('onOpenChange', value)
}

const title = (text: string) => () => createNode(Title, () => ({ text, class: 'submenu-title-wrapper' }))

const nestSubMenu = {
  key: '4',
  label: title('offset sub menu 2'),
  popupOffset: [10, 15],
  children: [
    { key: '4-1', label: 'inner inner' },
    { type: 'divider' as const },
    {
      key: '4-2',
      label: title('sub menu 1'),
      children: [
        {
          key: '4-2-0',
          label: title('sub 4-2-0'),
          children: [
            { key: '4-2-0-1', label: 'inner inner' },
            { key: '4-2-0-2', label: 'inner inner2' },
          ],
        },
        { key: '4-2-1', label: 'inn' },
        {
          key: '4-2-2',
          label: title('sub menu 4'),
          children: [
            { key: '4-2-2-1', label: 'inner inner' },
            { key: '4-2-2-2', label: 'inner inner2' },
          ],
        },
        {
          key: '4-2-3',
          label: title('sub menu 3'),
          children: [
            { key: '4-2-3-1', label: 'inner inner' },
            { key: '4-2-3-2', label: 'inner inner2' },
          ],
        },
      ],
    },
  ],
}

const subMenu = {
  key: '1',
  label: title('sub menu'),
  children: [
    { key: '1-1', label: '0-1' },
    { key: '1-2', label: '0-2' },
  ],
}

const items1: MenuProps['items'] = [
  subMenu,
  nestSubMenu,
  { key: '2', label: '1' },
  { key: '3', label: 'outer' },
  { key: '5', label: 'disabled', disabled: true },
  { key: '6', label: 'outer3' },
]

const items2: MenuProps['items'] = [
  subMenu,
  { key: '2', label: '1' },
  { key: '3', label: 'outer' },
]

const customizeIndicator = () => createNode(Title, () => ({ text: 'Add More Items' }))

const toggled = ref(false)
const customized = ref(false)
</script>

<template>
  <div>
    <div v-if="updateChildrenAndOverflowedIndicator">
      <button type="button" @click="toggled = !toggled">
        toggle children
      </button>
      <button type="button" @click="customized = !customized">
        toggle overflowedIndicator
      </button>
    </div>
    <Menu
      :items="toggled ? items2 : items1"
      :trigger-sub-menu-action="triggerSubMenuAction"
      :selected-keys="['3']"
      :overflowed-indicator="customized ? customizeIndicator : undefined"
      :mode="mode"
      :default-motions="defaultMotions"
      :motion="motion"
      :default-open-keys="defaultOpenKeys"
      @click="handleClick"
      @open-change="onOpenChange"
    />
  </div>
</template>
