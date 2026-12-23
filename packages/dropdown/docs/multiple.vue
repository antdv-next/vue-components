<script setup lang="ts">
import Menu, { Divider, Item as MenuItem } from '@v-c/menu'
import { ref } from 'vue'
import Dropdown from '../src'

const open = ref(false)
let selectedKeys: string[] = []

function onOpenChange(nextOpen: boolean) {
  console.log('open', nextOpen)
  open.value = nextOpen
}

function saveSelected({ selectedKeys: keys }: { selectedKeys: string[] }) {
  selectedKeys = keys
}

function confirm() {
  console.log(selectedKeys)
  open.value = false
}
</script>

<template>
  <Dropdown
    :trigger="['click']"
    :open="open"
    animation="slide-up"
    @open-change="onOpenChange"
  >
    <button>open</button>
    <template #overlay>
      <Menu
        :style="{ width: '140px' }"
        multiple
        @select="saveSelected"
        @deselect="saveSelected"
      >
        <MenuItem key="1">
          one
        </MenuItem>
        <MenuItem key="2">
          two
        </MenuItem>
        <Divider />
        <MenuItem key="confirm" disabled>
          <button
            :style="{
              cursor: 'pointer',
              color: '#000',
              pointerEvents: 'visible',
            }"
            @click="confirm"
          >
            确定
          </button>
        </MenuItem>
      </Menu>
    </template>
  </Dropdown>
</template>
