<script setup lang="ts">
import Menu, { Item as MenuItem } from '@v-c/menu'
import { ref } from 'vue'
import Dropdown from '../src'

const longList = ref(false)

function makeLong() {
  longList.value = true
}

function makeShort() {
  longList.value = false
}
</script>

<template>
  <div>
    <Dropdown>
      <button>Actions</button>
      <template #overlay>
        <Menu>
          <MenuItem key="1">
            1st item
          </MenuItem>
          <MenuItem key="2">
            2nd item
          </MenuItem>
          <MenuItem v-if="longList" key="3">
            3rd LONG SUPER LONG item
          </MenuItem>
        </Menu>
      </template>
    </Dropdown>
    <button style="margin-left: 8px" @click="makeLong">
      Long List
    </button>
    <button style="margin-left: 8px" @click="makeShort">
      Short List
    </button>
  </div>
</template>
