<script setup lang="ts">
import type { AlignType } from '../src'
import Trigger from '../src'
import './assets/index.less'

const popupAlign: AlignType = {
  points: ['bc', 'tc'],
  overflow: {
    shiftX: 50,
    adjustY: true,
  },
  offset: [0, -10],
}

const getPopupContainer = (item: HTMLElement) => item?.parentElement || document.body
</script>

<template>
  <Trigger
    arrow
    action="click"
    :popup-style="{ boxShadow: '0 0 5px red', position: 'absolute' }"
    :get-popup-container="getPopupContainer"
    :popup-align="popupAlign"
    stretch="minWidth"
    auto-destroy
  >
    <span
      :style="{
        background: 'green',
        color: '#FFF',
        paddingBlock: '30px',
        paddingInline: '70px',
        opacity: 0.9,
        display: 'inline-block',
        marginLeft: '500px',
        marginTop: '200px',
      }"
    >
      Target
    </span>
    <template #popup>
      <div style="background: yellow; border: 1px solid blue; width: 200px; height: 60px; opacity: 0.9">
        Popup
      </div>
    </template>
  </Trigger>
</template>
