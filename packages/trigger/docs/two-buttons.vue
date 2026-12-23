<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { BuildInPlacements } from '../src'
import { computed, ref } from 'vue'
import Trigger, { UniqueProvider } from '../src'
import './assets/index.less'

const LEAVE_DELAY = 0.2

const builtinPlacements: BuildInPlacements = {
  left: {
    points: ['cr', 'cl'],
    offset: [-10, 0],
  },
  right: {
    points: ['cl', 'cr'],
    offset: [10, 0],
  },
  top: {
    points: ['bc', 'tc'],
    offset: [0, -10],
  },
  bottom: {
    points: ['tc', 'bc'],
    offset: [0, 10],
  },
}

const popupStyle: CSSProperties = {
  border: '1px solid #ccc',
  padding: '10px',
  background: 'white',
  boxSizing: 'border-box',
}

const popupMotion = {
  name: 'vc-trigger-popup-zoom',
}

const useUniqueProvider = ref(true)
const triggerControl = ref<'button1' | 'button2' | 'none'>('none')

function visibleFor(name: 'button1' | 'button2') {
  return computed(() => {
    if (triggerControl.value === 'none') {
      return undefined
    }
    return triggerControl.value === name
  })
}

const button1Visible = visibleFor('button1')
const button2Visible = visibleFor('button2')

const options = [
  { value: 'button1', label: 'Button 1 显示 Trigger' },
  { value: 'button2', label: 'Button 2 显示 Trigger' },
  { value: 'none', label: '都不受控 (Hover 控制)' },
]
</script>

<template>
  <component :is="useUniqueProvider ? UniqueProvider : 'div'">
    <div style="margin: 100px">
      <div style="display: flex; gap: 20px; margin-bottom: 24px">
        <Trigger
          :mouse-leave-delay="LEAVE_DELAY"
          :action="['hover']"
          popup-placement="top"
          :builtin-placements="builtinPlacements"
          :popup-visible="button1Visible"
          :popup-motion="popupMotion"
          :popup-style="popupStyle"
          unique
        >
          <button type="button">
            左侧按钮
          </button>
          <template #popup>
            <div>这是左侧按钮的提示信息</div>
          </template>
        </Trigger>

        <Trigger
          :mouse-leave-delay="LEAVE_DELAY"
          :action="['hover']"
          popup-placement="top"
          :builtin-placements="builtinPlacements"
          :popup-visible="button2Visible"
          :popup-motion="popupMotion"
          :popup-style="popupStyle"
          unique
        >
          <button type="button">
            Right Button
          </button>
          <template #popup>
            <div>This is the tooltip for the right button</div>
          </template>
        </Trigger>
      </div>

      <div style="margin-bottom: 16px">
        <label style="display: inline-flex; align-items: center; gap: 4px">
          <input v-model="useUniqueProvider" type="checkbox">
          使用 UniqueProvider
        </label>
      </div>

      <div style="display: flex; flex-direction: column; gap: 8px">
        <span>Trigger 控制:</span>
        <label v-for="option in options" :key="option.value" style="display: inline-flex; align-items: center; gap: 4px">
          <input v-model="triggerControl" type="radio" name="triggerControl" :value="option.value">
          {{ option.label }}
        </label>
      </div>
    </div>
  </component>
</template>
