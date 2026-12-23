<script setup lang="ts">
import type { ActionType, AlignType, BuildInPlacements } from '../src'
import { computed, reactive } from 'vue'
import Trigger from '../src'
import InnerTarget from './parts/InnerTarget.vue'
import './assets/index.less'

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
  topLeft: {
    points: ['bl', 'tl'],
    offset: [0, -10],
  },
  topRight: {
    points: ['br', 'tr'],
    offset: [0, -10],
  },
  bottomRight: {
    points: ['tr', 'br'],
    offset: [0, 10],
  },
  bottomLeft: {
    points: ['tl', 'bl'],
    offset: [0, 10],
  },
}

const getPopupContainer = (trigger: HTMLElement) => trigger.parentNode as HTMLElement

const state = reactive({
  mask: false,
  maskClosable: true,
  placement: 'bottom',
  trigger: {
    click: true,
  } as Partial<Record<ActionType, boolean>>,
  offsetX: undefined as string | undefined,
  offsetY: undefined as string | undefined,
  stretch: 'minWidth',
  transitionName: 'vc-trigger-popup-zoom',
  destroyed: false,
  destroyPopupOnHide: false,
  autoDestroy: false,
  mobile: false,
})

const popupAlign = computed<AlignType>(() => ({
  offset: [state.offsetX, state.offsetY] as AlignType['offset'],
  overflow: {
    adjustX: 1,
    adjustY: 1,
  },
}))

const actions = computed(() => Object.keys(state.trigger) as ActionType[])

const mobileConfig = computed(() => (state.mobile
  ? {
      mask: true,
      motion: { name: 'vc-trigger-popup-zoom' },
      maskMotion: { name: 'vc-trigger-mask-fade' },
    }
  : undefined))

function onTransitionChange(event: Event) {
  state.transitionName = (event.target as HTMLInputElement).checked ? 'vc-trigger-popup-zoom' : ''
}

function onTriggerChange(name: ActionType, event: Event) {
  const target = event.target as HTMLInputElement
  const next = { ...state.trigger }
  if (target.checked) {
    next[name] = true
  }
  else {
    delete next[name]
  }
  state.trigger = next
}

function onOffsetXChange(event: Event) {
  state.offsetX = (event.target as HTMLInputElement).value || undefined
}

function onOffsetYChange(event: Event) {
  state.offsetY = (event.target as HTMLInputElement).value || undefined
}

function afterOpenChange(visible: boolean) {
  console.log('tooltip', visible)
}
</script>

<template>
  <div v-if="!state.destroyed">
    <div style="margin: 10px 20px">
      <label>
        placement:
        <select v-model="state.placement">
          <option
            v-for="item in ['right', 'left', 'top', 'bottom', 'topLeft', 'topRight', 'bottomRight', 'bottomLeft']"
            :key="item"
            :value="item"
          >
            {{ item }}
          </option>
        </select>
      </label>
      &nbsp;&nbsp;&nbsp;&nbsp;
      <label>
        Stretch:
        <select v-model="state.stretch">
          <option value="">
            --NONE--
          </option>
          <option value="width">
            width
          </option>
          <option value="minWidth">
            minWidth
          </option>
          <option value="height">
            height
          </option>
          <option value="minHeight">
            minHeight
          </option>
        </select>
      </label>
      &nbsp;&nbsp;&nbsp;&nbsp;
      <label>
        <input
          value="vc-trigger-popup-zoom"
          type="checkbox"
          :checked="state.transitionName === 'vc-trigger-popup-zoom'"
          @change="onTransitionChange"
        >
        transitionName
      </label>
      &nbsp;&nbsp;&nbsp;&nbsp; trigger:
      <label v-for="name in (['hover', 'focus', 'click', 'contextMenu'] as const)" :key="name">
        <input
          :value="name"
          type="checkbox"
          :checked="!!state.trigger[name]"
          @change="onTriggerChange(name, $event)"
        >
        {{ name }}
      </label>
      &nbsp;&nbsp;&nbsp;&nbsp;
      <label>
        <input v-model="state.destroyPopupOnHide" type="checkbox">
        destroyPopupOnHide
      </label>
      &nbsp;&nbsp;&nbsp;&nbsp;
      <label>
        <input v-model="state.autoDestroy" type="checkbox">
        autoDestroy
      </label>
      &nbsp;&nbsp;&nbsp;&nbsp;
      <label>
        <input v-model="state.mask" type="checkbox">
        mask
      </label>
      &nbsp;&nbsp;&nbsp;&nbsp;
      <label>
        <input v-model="state.maskClosable" type="checkbox">
        maskClosable
      </label>
      &nbsp;&nbsp;&nbsp;&nbsp;
      <label>
        <input v-model="state.mobile" type="checkbox">
        mobile
      </label>
      <br>
      <label>
        offsetX:
        <input type="text" style="width: 50px" :value="state.offsetX ?? ''" @change="onOffsetXChange">
      </label>
      &nbsp;&nbsp;&nbsp;&nbsp;
      <label>
        offsetY:
        <input type="text" style="width: 50px" :value="state.offsetY ?? ''" @change="onOffsetYChange">
      </label>
      &nbsp;&nbsp;&nbsp;&nbsp;
      <button type="button" @click="state.destroyed = true">
        destroy
      </button>
    </div>

    <div style="margin: 120px; position: relative">
      <!-- `destroyPopupOnHide` is the former name of `autoDestroy` -->
      <Trigger
        :get-popup-container="getPopupContainer"
        :popup-align="popupAlign"
        :popup-placement="state.placement"
        :auto-destroy="state.autoDestroy || state.destroyPopupOnHide"
        :mask="state.mask"
        :mask-closable="state.maskClosable"
        :mask-motion="{ name: 'vc-trigger-mask-fade' }"
        :stretch="state.stretch || undefined"
        :action="actions"
        :builtin-placements="builtinPlacements"
        arrow
        :popup-style="{
          border: '1px solid red',
          padding: '10px',
          background: 'white',
          boxSizing: 'border-box',
        }"
        :popup-motion="{ name: state.transitionName }"
        :mobile="mobileConfig"
        :after-open-change="afterOpenChange"
      >
        <InnerTarget @click.prevent />
        <template #popup>
          <div>i am a popup</div>
        </template>
      </Trigger>
    </div>
  </div>
</template>
