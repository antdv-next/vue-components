<script setup lang="ts">
import Menu, { Divider, Item as MenuItem } from '@v-c/menu'
import Dropdown from '../src'

function onSelect({ key }: { key: string }) {
  console.log(`${key} selected`)
}

function onOpenChange(open: boolean) {
  console.log(open)
}
</script>

<template>
  <div style="margin: 20px">
    <div style="height: 100px" />
    <div>
      <Dropdown
        auto-focus
        :trigger="['click']"
        animation="slide-up"
        @open-change="onOpenChange"
      >
        <button style="width: 100px">
          open
        </button>
        <template #overlay>
          <Menu @select="onSelect">
            <MenuItem key="0" disabled>
              disabled
            </MenuItem>
            <MenuItem key="1">
              one
            </MenuItem>
            <Divider />
            <MenuItem key="2">
              two
            </MenuItem>
          </Menu>
        </template>
      </Dropdown>
    </div>
  </div>
</template>
