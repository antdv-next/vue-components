<script setup lang="ts">
import Menu, { Item as MenuItem } from '@v-c/menu'
import Dropdown from '../src'
</script>

<template>
  <Dropdown
    :trigger="['contextMenu']"
    animation="slide-up"
    align-point
  >
    <div
      role="button"
      :style="{
        border: '1px solid #000',
        padding: '100px 0',
        textAlign: 'center',
      }"
    >
      Right click me!
    </div>
    <template #overlay>
      <Menu :style="{ width: '140px' }">
        <MenuItem key="1">
          one
        </MenuItem>
        <MenuItem key="2">
          two
        </MenuItem>
      </Menu>
    </template>
  </Dropdown>
</template>
