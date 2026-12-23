<script setup lang="ts">
import Menu, { Divider, Item as MenuItem } from '@v-c/menu'
import { ref } from 'vue'
import Dropdown from '../src'
import './assets/index.less'

const log = ref('')
</script>

<template>
  <div style="padding: 40px">
    <Dropdown :trigger="['click']" auto-focus animation="slide-up" @overlay-click="log += ' clicked'">
      <button type="button" class="target">
        open
      </button>
      <template #overlay>
        <Menu :on-select="({ key }: any) => log = `${key} selected`">
          <MenuItem key="0" event-key="0" disabled>
            disabled
          </MenuItem>
          <MenuItem key="1" event-key="1">
            one
          </MenuItem>
          <Divider />
          <MenuItem key="2" event-key="2">
            two
          </MenuItem>
        </Menu>
      </template>
    </Dropdown>
  </div>
  <p>{{ log }}</p>
</template>
