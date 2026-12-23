<script setup lang="ts">
import type { CSSProperties } from 'vue'
import createNode from '@v-c/util/dist/createNode'
import Tooltip from '../src'
import ArrowInner from './parts/ArrowInner.vue'
import './assets/bootstrap_white.less'

const rows = [
  [
    { placement: 'left', label: 'Left' },
    { placement: 'top', label: 'Top' },
    { placement: 'bottom', label: 'Bottom' },
    { placement: 'right', label: 'Right' },
  ],
  [
    { placement: 'leftTop', label: 'Left Top' },
    { placement: 'leftBottom', label: 'Left Bottom' },
    { placement: 'rightTop', label: 'Right Top' },
    { placement: 'rightBottom', label: 'Right Bottom' },
  ],
  [
    { placement: 'topLeft', label: 'Top Left' },
    { placement: 'topRight', label: 'Top Right' },
    { placement: 'bottomLeft', label: 'Bottom Left' },
    { placement: 'bottomRight', label: 'Bottom Right' },
  ],
]

const cellStyle: CSSProperties = {
  display: 'table-cell',
  height: '60px',
  width: '80px',
  textAlign: 'center',
  background: '#f6f6f6',
  verticalAlign: 'middle',
  border: '5px solid white',
}

const arrowContent = () => createNode(ArrowInner)
</script>

<template>
  <div style="display: table; padding: 120px">
    <div v-for="(row, index) in rows" :key="index" style="display: table-row">
      <Tooltip v-for="{ placement, label } in row" :key="placement" :placement="placement" :arrow-content="arrowContent">
        <a href="#" :style="cellStyle">
          {{ label }}
        </a>
        <template #overlay>
          <span>Tooltip Text</span>
        </template>
      </Tooltip>
    </div>
  </div>
</template>
