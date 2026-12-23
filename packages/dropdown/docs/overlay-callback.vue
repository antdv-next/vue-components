<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import Dropdown from '../src'
import SelectMenu from './parts/SelectMenu.vue'

function onSelect({ key }: { key: string }) {
  console.log(`${key} selected`)
}

function onOpenChange(open: boolean) {
  console.log(open)
}

function menuCallback() {
  return createNode(SelectMenu, () => ({ onSelect }))
}
</script>

<template>
  <div style="margin: 20px">
    <div style="height: 100px" />
    <div>
      <Dropdown
        :trigger="['click']"
        :overlay="menuCallback"
        animation="slide-up"
        @open-change="onOpenChange"
      >
        <button style="width: 100px">
          open
        </button>
      </Dropdown>
    </div>
  </div>
</template>
