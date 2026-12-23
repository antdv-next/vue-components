<script setup lang="ts">
import type { ActionType } from '@v-c/trigger'
import type { CSSProperties } from 'vue'
import type { TooltipProps } from '../src/interface'
import { computed, reactive } from 'vue'
import Tooltip from '../src'
import placements from '../src/placements'
import './assets/bootstrap.less'

type OffsetType = NonNullable<NonNullable<TooltipProps['align']>['offset']>[number]

interface DestroyOption {
  name: string
  value: number
}

const destroyTooltipOptions: DestroyOption[] = [
  {
    name: 'don\'t destroy',
    value: 0,
  },
  {
    name: 'destroy',
    value: 1,
  },
]

const destroyOnHiddenPresets = [false, true]

const state = reactive({
  destroyOnHidden: destroyOnHiddenPresets[0],
  placement: 'right',
  transitionName: 'vc-tooltip-zoom',
  trigger: {
    hover: 1,
    click: 0,
    focus: 0,
  } as Partial<Record<ActionType, number>>,
  offsetX: placements.right?.offset?.[0],
  offsetY: placements.right?.offset?.[1],
  overlayInnerStyle: undefined as CSSProperties | undefined,
})

const triggerActions = computed<ActionType[]>(() => Object.keys(state.trigger) as ActionType[])

function onPlacementChange(event: Event) {
  const select = event.target as HTMLSelectElement
  const placement = select.value
  const placementConfig = (placements as Record<string, typeof placements.right>)[placement]
  state.placement = placement
  state.offsetX = placementConfig?.offset?.[0]
  state.offsetY = placementConfig?.offset?.[1]
}

function onTransitionChange(event: Event) {
  const input = event.target as HTMLInputElement
  state.transitionName = input.checked ? input.value : ''
}

function onTriggerChange(event: Event) {
  const input = event.target as HTMLInputElement
  const action = input.value as ActionType
  if (input.checked) {
    state.trigger[action] = 1
  }
  else {
    delete state.trigger[action]
  }
}

function onOffsetXChange(event: Event) {
  const input = event.target as HTMLInputElement
  state.offsetX = (input.value || undefined) as OffsetType | undefined
}

function onOffsetYChange(event: Event) {
  const input = event.target as HTMLInputElement
  state.offsetY = (input.value || undefined) as OffsetType | undefined
}

function onVisibleChange(visible: boolean) {
  console.log('tooltip', visible)
}

function onDestroyChange(event: Event) {
  const select = event.target as HTMLSelectElement
  const value = Number(select.value)
  state.destroyOnHidden = destroyOnHiddenPresets[value]
}

function onOverlayInnerStyleChange() {
  state.overlayInnerStyle = state.overlayInnerStyle ? undefined : { background: 'red' }
}
</script>

<template>
  <div>
    <div style="margin: 10px 20px; display: flex; flex-wrap: wrap; align-items: center; gap: 16px">
      <label style="display: inline-flex; align-items: center; gap: 8px">
        <span>placement:</span>
        <select :value="state.placement" @change="onPlacementChange">
          <option v-for="(_, placement) in placements" :key="placement" :value="placement">
            {{ placement }}
          </option>
        </select>
      </label>
      <label style="display: inline-flex; align-items: center; gap: 8px">
        <input
          value="vc-tooltip-zoom"
          type="checkbox"
          :checked="state.transitionName === 'vc-tooltip-zoom'"
          @change="onTransitionChange"
        >
        <span>transitionName</span>
      </label>
      <label style="display: inline-flex; align-items: center; gap: 8px">
        <span>destroyOnHidden:</span>
        <select @change="onDestroyChange">
          <option v-for="{ name, value } in destroyTooltipOptions" :key="value" :value="value">
            {{ name }}
          </option>
        </select>
      </label>
      <span>trigger:</span>
      <label style="display: inline-flex; align-items: center; gap: 4px">
        <input
          value="hover"
          :checked="!!state.trigger.hover"
          type="checkbox"
          @change="onTriggerChange"
        >
        <span>hover</span>
      </label>
      <label style="display: inline-flex; align-items: center; gap: 4px">
        <input
          value="focus"
          :checked="!!state.trigger.focus"
          type="checkbox"
          @change="onTriggerChange"
        >
        <span>focus</span>
      </label>
      <label style="display: inline-flex; align-items: center; gap: 4px">
        <input
          value="click"
          :checked="!!state.trigger.click"
          type="checkbox"
          @change="onTriggerChange"
        >
        <span>click</span>
      </label>
      <label style="display: inline-flex; align-items: center; gap: 8px">
        <span>offsetX:</span>
        <input type="text" :value="state.offsetX ?? ''" style="width: 50px" @change="onOffsetXChange">
      </label>
      <label style="display: inline-flex; align-items: center; gap: 8px">
        <span>offsetY:</span>
        <input type="text" :value="state.offsetY ?? ''" style="width: 50px" @change="onOffsetYChange">
      </label>
      <label style="display: inline-flex; align-items: center; gap: 4px">
        <input
          value="overlayInnerStyle"
          :checked="!!state.overlayInnerStyle"
          type="checkbox"
          @change="onOverlayInnerStyleChange"
        >
        <span>overlayInnerStyle(red background)</span>
      </label>
    </div>
    <div style="margin: 100px">
      <Tooltip
        :placement="state.placement"
        :mouse-enter-delay="0"
        :mouse-leave-delay="0.1"
        :destroy-on-hidden="state.destroyOnHidden"
        :trigger="triggerActions"
        :align="{
          offset: [state.offsetX!, state.offsetY!],
        }"
        :motion="{ name: state.transitionName }"
        :styles="{ container: state.overlayInnerStyle }"
        @visible-change="onVisibleChange"
      >
        <div style="height: 100px; width: 100px; border: 1px solid red">
          trigger
        </div>
        <template #overlay>
          <div style="height: 50px; width: 50px">
            i am a tooltip
          </div>
        </template>
      </Tooltip>
    </div>
  </div>
</template>
