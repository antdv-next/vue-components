<script setup lang="ts">
import type { ActionType, AlignType, BuildInPlacements } from '../src'
import { ref } from 'vue'
import Trigger from '../src'
import './assets/index.less'

const builtinPlacements: BuildInPlacements = {
  topLeft: {
    points: ['tl', 'tl'],
  },
}

const action = ref<ActionType>('click')
const mouseEnterDelay = ref(0)

const popupAlign: AlignType = {
  overflow: {
    adjustX: 1,
    adjustY: 1,
  },
}

function onDelayChange(event: Event) {
  mouseEnterDelay.value = Number((event.target as HTMLInputElement).value) || 0
}
</script>

<template>
  <div>
    <label>
      Trigger type:<select v-model="action">
        <option value="click">
          click
        </option>
        <option value="hover">
          hover
        </option>
        <option value="contextMenu">
          contextMenu
        </option>
      </select>
    </label>
    <label v-if="action === 'hover'" style="margin-left: 8px">
      Mouse enter delay:<input type="text" :value="mouseEnterDelay" @change="onDelayChange">
    </label>
    <div style="margin: 50px">
      <Trigger
        popup-placement="topLeft"
        :action="[action]"
        :popup-align="popupAlign"
        :mouse-enter-delay="mouseEnterDelay"
        popup-class-name="point-popup"
        :builtin-placements="builtinPlacements"
        align-point
      >
        <div style="border: 1px solid red; padding: 100px 0; text-align: center">
          Interactive region
        </div>
        <template #popup>
          <div style="padding: 20px; background: rgba(0, 255, 0, 0.3); pointer-events: none">
            This is popup
          </div>
        </template>
      </Trigger>
    </div>
  </div>
</template>
