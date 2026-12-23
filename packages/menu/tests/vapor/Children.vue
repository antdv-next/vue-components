<script setup lang="ts">
import type { MenuProps } from '../../src'
import Menu, { Divider, MenuItem, MenuItemGroup, SubMenu } from '../../src'
import Counter from './Counter.vue'

const props = defineProps<{ options?: MenuProps, keys: string[], extra?: boolean, noKey?: boolean }>()
</script>

<template>
  <Menu v-bind="props.options">
    <MenuItem key="first" title="tip">
      <Counter label="first" />
    </MenuItem>
    <SubMenu key="sub" title="Sub">
      <MenuItemGroup title="Group">
        <MenuItem v-for="item in keys" :key="item" :event-key="item">
          {{ item }}
        </MenuItem>
      </MenuItemGroup>
      <SubMenu v-if="extra" key="deep" title="Deep">
        <MenuItem key="deepest">
          deepest
        </MenuItem>
      </SubMenu>
    </SubMenu>
    <Divider />
    <MenuItem v-if="noKey">
      no key
    </MenuItem>
    <MenuItem key="off" disabled>
      off
    </MenuItem>
  </Menu>
</template>
