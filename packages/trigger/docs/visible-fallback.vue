<script setup lang="ts">
import type { BuildInPlacements, TriggerRef } from '../src'
import { computed, ref } from 'vue'
import Trigger from '../src'
import './assets/index.less'

const builtinPlacements: BuildInPlacements = {
  top: {
    points: ['bc', 'tc'],
    overflow: {
      adjustX: true,
      adjustY: true,
    },
    offset: [0, 0],
    htmlRegion: 'visibleFirst',
  },
  bottom: {
    points: ['tc', 'bc'],
    overflow: {
      adjustX: true,
      adjustY: true,
    },
    offset: [0, 0],
    htmlRegion: 'visibleFirst',
  },
}

const enoughTop = ref(true)
const triggerRef = ref<TriggerRef>()

const dynamicTop = computed(() => (enoughTop.value ? '200px' : '90px'))

const placement = computed(() => (enoughTop.value ? 'bottom' : 'top'))

function forceAlign() {
  triggerRef.value?.forceAlign?.()
}

function onEnoughTopChange() {
  requestAnimationFrame(forceAlign)
}

const getPopupContainer = (node: HTMLElement) => node?.parentNode as HTMLElement
</script>

<template>
  <div>
    <p>`visibleFirst` should not show in hidden region if still scrollable</p>

    <label>
      <input v-model="enoughTop" type="checkbox" @change="onEnoughTopChange">Enough Top (Placement: bottom)
    </label>

    <div
      :style="{
        position: 'absolute',
        left: '50%',
        top: 'calc(100vh - 100px - 90px - 50px)',
        transform: 'translateX(-50%)',
        boxShadow: '0 0 1px blue',
        overflow: 'hidden',
        width: '500px',
        height: '1000px',
      }"
    >
      <Trigger
        ref="triggerRef"
        arrow
        action="click"
        popup-visible
        :get-popup-container="getPopupContainer"
        :popup-style="{ boxShadow: '0 0 5px red' }"
        :popup-placement="placement"
        :builtin-placements="builtinPlacements"
        stretch="minWidth"
      >
        <span
          :style="{
            background: 'green',
            color: '#FFF',
            opacity: 0.9,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100px',
            height: '100px',
            position: 'absolute',
            left: '50%',
            top: dynamicTop,
            transform: 'translateX(-50%)',
          }"
        >
          Target
        </span>
        <template #popup>
          <div
            :style="{
              background: 'yellow',
              border: '1px solid blue',
              width: '300px',
              height: '100px',
              opacity: 0.9,
              boxSizing: 'border-box',
            }"
          >
            Should Always place bottom
          </div>
        </template>
      </Trigger>
    </div>
  </div>
</template>
