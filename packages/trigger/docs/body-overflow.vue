<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { AlignType } from '../src'
import { ref } from 'vue'
import Trigger from '../src'
import PortalNode from './parts/PortalNode.vue'
import './assets/index.less'

// Templates of SFCs do not allow `<style>`
const styleTag = 'style'

const popupAlign: AlignType = {
  points: ['tc', 'bc'],
  overflow: {
    shiftX: 50,
    adjustY: true,
  },
  htmlRegion: 'scroll',
}

const commonStyle: CSSProperties = {
  paddingBlock: '30px',
  paddingInline: '70px',
  opacity: 0.9,
  transform: 'scale(0.6)',
  display: 'inline-block',
}

const commonPopupStyle: CSSProperties = {
  background: 'yellow',
  border: '1px solid blue',
  width: '200px',
  height: '60px',
  opacity: 0.9,
}

const popupStyle = { boxShadow: '0 0 5px red' }

const motion = { name: 'vc-trigger-popup-zoom' }

const open = ref(false)
const open1 = ref(false)
const open2 = ref(false)
const open3 = ref(false)

function onOpenChange(val: boolean) {
  console.log('Visible Change:', val)
  open.value = val
}

function onOpen1Change(val: boolean) {
  console.log('Visible Change:', val)
  open1.value = val
}

function onOpen2Change(val: boolean) {
  console.log('Visible Change:', val)
  open2.value = val
}

function onOpen3Change(val: boolean) {
  console.log('Visible Change:', val)
  open3.value = val
}
</script>

<template>
  <div>
    <component :is="styleTag">
      body { overflow-x: hidden; }
    </component>

    <Trigger
      arrow
      :popup-visible="open"
      :popup-motion="motion"
      :popup-style="popupStyle"
      :popup-align="popupAlign"
      @open-change="onOpenChange"
    >
      <button :style="commonStyle">
        Target Hover
      </button>
      <template #popup>
        <div :style="commonPopupStyle">
          <button @click="open = false">
            Close
          </button>

          <PortalNode />
        </div>
      </template>
    </Trigger>

    <Trigger
      arrow
      action="click"
      :popup-visible="open1"
      :popup-motion="motion"
      :popup-style="popupStyle"
      :popup-align="popupAlign"
      @open-change="onOpen1Change"
    >
      <span :style="{ ...commonStyle, background: 'green', color: '#FFF' }">
        Target Click
      </span>
      <template #popup>
        <div :style="commonPopupStyle">
          <button @click="open1 = false">
            Close
          </button>
        </div>
      </template>
    </Trigger>

    <Trigger
      arrow
      action="contextMenu"
      :popup-visible="open2"
      :popup-motion="motion"
      :popup-style="popupStyle"
      :popup-align="popupAlign"
      @open-change="onOpen2Change"
    >
      <span :style="{ ...commonStyle, background: 'blue', color: '#FFF' }">
        Target ContextMenu1
      </span>
      <template #popup>
        <div :style="commonPopupStyle">
          Target ContextMenu1
        </div>
      </template>
    </Trigger>

    <Trigger
      arrow
      action="contextMenu"
      :popup-visible="open3"
      :popup-motion="motion"
      :popup-style="popupStyle"
      :popup-align="popupAlign"
      @open-change="onOpen3Change"
    >
      <span :style="{ ...commonStyle, background: 'blue', color: '#FFF' }">
        Target ContextMenu2
      </span>
      <template #popup>
        <div :style="commonPopupStyle">
          Target ContextMenu2
        </div>
      </template>
    </Trigger>
  </div>
</template>
