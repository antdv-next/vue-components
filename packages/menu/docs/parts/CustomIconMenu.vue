<script setup lang="ts">
import type { MenuProps, RenderIconInfo } from '../../src'
import createNode from '@v-c/util/dist/createNode'
import Menu, { Divider, Item as MenuItem, SubMenu } from '../../src'
import ArrowIcon from './ArrowIcon.vue'
import Title from './Title.vue'

defineProps<{
  mode: MenuProps['mode']
  defaultOpenKeys?: string[]
  motion?: MenuProps['motion']
}>()

function handleClick(info: any) {
  console.log(`clicked ${info.key}`)
  console.log(info)
}

function onOpenChange(value: any) {
  console.log('onOpenChange', value)
}

function itemIcon(props: RenderIconInfo) {
  return createNode(ArrowIcon, () => ({
    style: {
      position: 'absolute',
      right: '1rem',
      color: props.isSelected ? 'pink' : 'inherit',
    },
  }))
}

function expandIcon(props: RenderIconInfo) {
  return createNode(ArrowIcon, () => ({
    style: {
      position: 'absolute',
      right: '1rem',
      color: 'lightblue',
      transform: `rotate(${props.isOpen ? 90 : 0}deg)`,
    },
  }))
}

const title = (text: string) => createNode(Title, () => ({ text }))
</script>

<template>
  <Menu
    :mode="mode"
    :default-open-keys="defaultOpenKeys"
    :motion="motion"
    :item-icon="itemIcon"
    :expand-icon="expandIcon"
    @click="handleClick"
    @open-change="onOpenChange"
  >
    <SubMenu key="1" :title="() => title('sub menu')">
      <MenuItem key="1-1">
        0-1
      </MenuItem>
      <MenuItem key="1-2">
        0-2
      </MenuItem>
    </SubMenu>
    <SubMenu key="4" :title="() => title('offset sub menu 2')" :popup-offset="[10, 15]">
      <MenuItem key="4-1">
        inner inner
      </MenuItem>
      <Divider />
      <SubMenu key="4-2" :title="() => title('sub menu 3')">
        <SubMenu key="4-2-0" title="sub 4-2-0">
          <MenuItem key="4-2-0-1">
            inner inner
          </MenuItem>
          <MenuItem key="4-2-0-2">
            inner inner2
          </MenuItem>
        </SubMenu>
        <MenuItem key="4-2-1">
          inn
        </MenuItem>
        <SubMenu key="4-2-2" :title="() => title('sub menu 4')">
          <MenuItem key="4-2-2-1">
            inner inner
          </MenuItem>
          <MenuItem key="4-2-2-2">
            inner inner2
          </MenuItem>
        </SubMenu>
        <SubMenu key="4-2-3" title="sub 4-2-3">
          <MenuItem key="4-2-3-1">
            inner inner
          </MenuItem>
          <MenuItem key="4-2-3-2">
            inner inner2
          </MenuItem>
        </SubMenu>
      </SubMenu>
    </SubMenu>
    <MenuItem key="2">
      1
    </MenuItem>
    <MenuItem key="3">
      outer
    </MenuItem>
    <MenuItem disabled>
      disabled
    </MenuItem>
    <MenuItem key="5">
      outer3
    </MenuItem>
  </Menu>
</template>
