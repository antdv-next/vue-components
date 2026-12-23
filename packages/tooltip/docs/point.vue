<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import Tooltip from '../src'
import ArrowInner from './parts/ArrowInner.vue'
import './assets/bootstrap_white.less'

const arrowContent = () => createNode(ArrowInner)
</script>

<template>
  <div style="padding: 10px">
    <div style="border: 1px solid black; width: 100%; height: calc(100vh - 40px); box-sizing: border-box; overflow: auto">
      <div style="background: rgba(255,0,0,0.05); width: 300%; height: 200%; position: relative">
        <Tooltip
          placement="top"
          :styles="{ container: { width: '300px', height: '50px' } }"
          visible
          :arrow-content="arrowContent"
        >
          <div
            :style="{
              background: 'rgba(0,255,0,0.3)',
              width: '100px',
              height: '50px',
              position: 'absolute',
              left: '30%',
              top: '30%',
            }"
          >
            Hover Me
          </div>
          <template #overlay>
            <span>Tooltip Text</span>
          </template>
        </Tooltip>
      </div>
    </div>
  </div>
</template>
