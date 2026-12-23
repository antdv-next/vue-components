<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Slider from '../src'
import HandleTip from './parts/HandleTip.vue'

const custom = ref(true)
const value = ref([20, 60])

// The state is read inside of `createNode`, so in Vapor only the tip updates with it
function withTip(info: any): any {
  return [createNode(HandleTip, () => ({ value: info.value, dragging: info.dragging })), info.node]
}
</script>

<template>
  <div style="width: 400px; margin: 30px 20px;">
    <label><input v-model="custom" type="checkbox"> handleRender</label>
    <div style="margin-top: 30px;">
      <Slider range :value="value" :handle-render="custom ? withTip : undefined" @change="value = $event as number[]" />
    </div>
    <p>activeHandleRender: only for the handle in use</p>
    <div style="margin-top: 30px;">
      <Slider range :default-value="[30, 70]" :active-handle-render="withTip" />
    </div>
  </div>
</template>
