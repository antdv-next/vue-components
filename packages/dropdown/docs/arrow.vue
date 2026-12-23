<script setup lang="ts">
import Dropdown from '../src'
import SelectMenu from './parts/SelectMenu.vue'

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
        arrow
        :trigger="['click']"
        animation="slide-up"
        @open-change="onOpenChange"
      >
        <button style="width: 100px">
          open
        </button>
        <template #overlay>
          <SelectMenu @select="onSelect" />
        </template>
      </Dropdown>
    </div>
    <div>
      <Dropdown
        placement="topLeft"
        arrow
        :trigger="['click']"
        animation="slide-up"
        @open-change="onOpenChange"
      >
        <button style="width: 100px">
          open
        </button>
        <template #overlay>
          <SelectMenu @select="onSelect" />
        </template>
      </Dropdown>
    </div>
  </div>
</template>
