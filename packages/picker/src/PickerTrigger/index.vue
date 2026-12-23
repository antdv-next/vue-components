<script setup lang="ts">
import type { ActionType } from '@v-c/trigger'
import type { PickerTriggerProps, PickerTriggerSlots } from './interface'
import Trigger from '@v-c/trigger'
import { clsx } from '@v-c/util'
import { toRef } from 'vue'
import { usePickerContext } from '../PickerInput/context'
import { getRealPlacement } from '../utils/uiUtil'

defineOptions({ name: 'PickerTrigger', inheritAttrs: false })

const props = defineProps<PickerTriggerProps>()

defineSlots<PickerTriggerSlots>()

const BUILT_IN_PLACEMENTS = {
  bottomLeft: {
    points: ['tl', 'bl'],
    offset: [0, 4],
    overflow: {
      adjustX: 1,
      adjustY: 1,
    },
  },
  bottomRight: {
    points: ['tr', 'br'],
    offset: [0, 4],
    overflow: {
      adjustX: 1,
      adjustY: 1,
    },
  },
  topLeft: {
    points: ['bl', 'tl'],
    offset: [0, -4],
    overflow: {
      adjustX: 0,
      adjustY: 1,
    },
  },
  topRight: {
    points: ['br', 'tr'],
    offset: [0, -4],
    overflow: {
      adjustX: 0,
      adjustY: 1,
    },
  },
}

const SHOW_ACTION: ActionType[] = []
const HIDE_ACTION: ActionType[] = ['click']

const ctx = usePickerContext()
const dropdownPrefixCls = toRef(() => `${ctx.value.prefixCls}-dropdown`)

function onPopupVisibleChange(nextVisible: boolean) {
  if (!nextVisible) {
    props.onClose?.()
  }
}
</script>

<template>
  <Trigger
    :show-action="SHOW_ACTION"
    :hide-action="HIDE_ACTION"
    :popup-placement="getRealPlacement(placement, direction === 'rtl')"
    :builtin-placements="builtinPlacements || BUILT_IN_PLACEMENTS"
    :prefix-cls="dropdownPrefixCls"
    :popup-motion="transitionName ? { motionName: transitionName } as any : undefined"
    :popup-align="popupAlign"
    :popup-visible="visible"
    :popup-class-name="clsx(popupClassName, {
      [`${dropdownPrefixCls}-range`]: range,
      [`${dropdownPrefixCls}-rtl`]: direction === 'rtl',
    })"
    :popup-style="popupStyle"
    stretch="minWidth"
    :get-popup-container="getPopupContainer"
    :on-popup-visible-change="onPopupVisibleChange"
  >
    <template #target="{ bind, setRef }">
      <slot :on-root="setRef" :on-click="bind?.onClick" />
    </template>
    <template #popup>
      <slot name="popup" />
    </template>
  </Trigger>
</template>
