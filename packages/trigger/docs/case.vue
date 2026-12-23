<script setup lang="ts">
import type { ActionType, BuildInPlacements } from '../src'
import { computed, ref } from 'vue'
import Trigger from '../src'
import LabelItem from './parts/LabelItem.vue'
import './case.less'

const builtinPlacements: BuildInPlacements = {
  left: {
    points: ['cr', 'cl'],
  },
  right: {
    points: ['cl', 'cr'],
  },
  top: {
    points: ['bc', 'tc'],
  },
  bottom: {
    points: ['tc', 'bc'],
  },
  topLeft: {
    points: ['bl', 'tl'],
  },
  topRight: {
    points: ['br', 'tr'],
  },
  bottomRight: {
    points: ['tr', 'br'],
  },
  bottomLeft: {
    points: ['tl', 'bl'],
  },
}

const Motion = {
  name: 'case-motion',
}

const MaskMotion = {
  name: 'mask-motion',
}

const hover = ref(true)
const focus = ref(false)
const click = ref(false)
const contextMenu = ref(false)

const placement = ref('right')
const stretch = ref('')
const motion = ref(true)
const destroyPopupOnHide = ref(false)
const mask = ref(false)
const maskClosable = ref(true)
const forceRender = ref(false)
const offsetX = ref<number>(0)
const offsetY = ref<number>(0)

const actionsKeys = computed(() => {
  const actions: Record<ActionType, boolean> = {
    hover: hover.value,
    focus: focus.value,
    click: click.value,
    contextMenu: contextMenu.value,
  }
  return (Object.keys(actions) as ActionType[]).filter(key => actions[key])
})

function onOffsetXChange(event: Event) {
  const { value } = event.target as HTMLInputElement
  offsetX.value = value === '' ? 0 : Number(value)
}

function onOffsetYChange(event: Event) {
  const { value } = event.target as HTMLInputElement
  offsetY.value = value === '' ? 0 : Number(value)
}
</script>

<template>
  <div>
    <div style="margin: 10px 20px">
      <strong>Actions: </strong>
      <LabelItem title="Hover">
        <input v-model="hover" type="checkbox">
      </LabelItem>
      <LabelItem title="Focus">
        <input v-model="focus" type="checkbox">
      </LabelItem>
      <LabelItem title="Click">
        <input v-model="click" type="checkbox">
      </LabelItem>
      <LabelItem title="ContextMenu">
        <input v-model="contextMenu" type="checkbox">
      </LabelItem>

      <hr>

      <LabelItem title="Stretch">
        <select v-model="stretch">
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
      </LabelItem>

      <LabelItem title="Placement">
        <select v-model="placement">
          <option
            v-for="item in ['right', 'left', 'top', 'bottom', 'topLeft', 'topRight', 'bottomRight', 'bottomLeft']"
            :key="item"
            :value="item"
          >
            {{ item }}
          </option>
        </select>
      </LabelItem>

      <LabelItem title="Motion">
        <input v-model="motion" type="checkbox">
      </LabelItem>

      <LabelItem title="Destroy Popup On Hide">
        <input v-model="destroyPopupOnHide" type="checkbox">
      </LabelItem>

      <LabelItem title="Mask">
        <input v-model="mask" type="checkbox">
      </LabelItem>

      <LabelItem title="Mask Closable">
        <input v-model="maskClosable" type="checkbox">
      </LabelItem>

      <LabelItem title="Force Render">
        <input v-model="forceRender" type="checkbox">
      </LabelItem>

      <LabelItem title="OffsetX">
        <input :value="offsetX" @change="onOffsetXChange">
      </LabelItem>

      <LabelItem title="OffsetY">
        <input :value="offsetY" @change="onOffsetYChange">
      </LabelItem>
    </div>

    <div style="margin: 120px; position: relative">
      <Trigger
        :popup-align="{
          offset: [offsetX, offsetY],
          overflow: {
            adjustX: 1,
            adjustY: 1,
          },
        }"
        :popup-placement="placement"
        :auto-destroy="destroyPopupOnHide"
        :mask="mask"
        :mask-motion="motion ? MaskMotion : undefined"
        :mask-closable="maskClosable"
        :stretch="stretch || undefined"
        :action="actionsKeys"
        :builtin-placements="builtinPlacements"
        :force-render="forceRender"
        :popup-style="{
          border: '1px solid red',
          padding: '10px',
          background: 'white',
          boxSizing: 'border-box',
        }"
        :popup-motion="motion ? Motion : undefined"
      >
        <div style="display: inline-block; background: rgba(255, 0, 0, 0.05)" tabindex="0" role="button">
          <p>This is a example of trigger usage.</p>
          <p>You can adjust the value above</p>
          <p>which will also change the behaviour of popup.</p>
        </div>
        <template #popup>
          <div>i am a popup</div>
        </template>
      </Trigger>
    </div>
  </div>
</template>
