<script setup lang="ts">
import type { AlignType, BuildInPlacements } from '../src'
import { onMounted, ref } from 'vue'
import Trigger from '../src'
import './assets/index.less'

const builtinPlacements: BuildInPlacements = {
  topLeft: {
    points: ['bl', 'tl'],
    overflow: {
      shiftX: 50,
      adjustY: true,
    },
    offset: [0, 0],
    targetOffset: [10, 0],
  },
  bottomLeft: {
    points: ['tl', 'bl'],
    overflow: {
      adjustX: true,
      adjustY: true,
    },
  },
  top: {
    points: ['bc', 'tc'],
    overflow: {
      shiftX: 50,
      adjustY: true,
    },
    offset: [0, -10],
  },
  bottom: {
    points: ['tc', 'bc'],
    overflow: {
      shiftX: true,
      adjustY: true,
    },
    offset: [0, 10],
    htmlRegion: 'scroll',
  },
  left: {
    points: ['cr', 'cl'],
    overflow: {
      adjustX: true,
      shiftY: true,
    },
    offset: [-10, 0],
  },
  right: {
    points: ['cl', 'cr'],
    overflow: {
      adjustX: true,
      shiftY: 24,
    },
    offset: [10, 0],
  },
}

const popupPlacement = 'top'

console.log('Demo Render!')

const visible = ref(false)
const scale = ref('1')
const targetVisible = ref(true)

const scrollRef = ref<HTMLDivElement | null>(null)

onMounted(() => {
  if (scrollRef.value) {
    scrollRef.value.scrollLeft = window.innerWidth
    scrollRef.value.scrollTop = window.innerHeight / 2
  }
})

function onPopupAlign(domNode: HTMLElement, align: AlignType) {
  console.log('onPopupAlign:', domNode, align)
}
</script>

<template>
  <div id="demo-root" style="background: rgba(0, 0, 255, 0.1); padding: 16px">
    <div style="position: fixed; left: 0; top: 0; z-index: 9999">
      <input v-model.lazy="scale" type="number">
      <button type="button" @click="targetVisible = !targetVisible">
        Target Visible: ({{ targetVisible }})
      </button>
      <button type="button" @click="visible = true">
        Trigger Visible
      </button>
    </div>
    <div
      id="demo-holder"
      :style="{
        position: 'relative',
        width: 0,
        height: 0,
        zIndex: 999,
        transform: `scale(${scale})`,
        transformOrigin: 'top left',
      }"
    />
    <div
      ref="scrollRef"
      style="border: 1px solid red; padding: 10px; height: 100vh; background: #FFF; position: relative; overflow: auto"
    >
      <div
        :style="{
          height: '200vh',
          paddingTop: '100vh',
          width: 'calc(300vw)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
        }"
      >
        <Trigger
          :arrow="{ content: 'Arrow' }"
          action="click"
          :popup-motion="{ name: 'vc-trigger-popup-zoom' }"
          :popup-style="{ boxShadow: '0 0 5px red' }"
          :popup-visible="visible"
          :popup-placement="popupPlacement"
          :builtin-placements="builtinPlacements"
          stretch="minWidth"
          @open-change="visible = $event"
          @popup-align="onPopupAlign"
        >
          <span
            :style="{
              background: 'green',
              color: '#FFF',
              paddingBlock: '30px',
              paddingInline: '70px',
              opacity: 0.9,
              transform: 'scale(0.6)',
              display: targetVisible ? 'inline-block' : 'none',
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
      </div>
    </div>
  </div>
</template>
