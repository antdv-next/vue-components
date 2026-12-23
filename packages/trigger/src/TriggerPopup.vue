<script setup lang="ts">
import type { TriggerProps } from './interface'
import type { PopupState } from './popupState'
import { classNames } from '@v-c/util'
import { useTriggerContextProvider } from './context'
import Popup from './Popup'

/**
 * The popup of a trigger, in a component of its own: an align only updates this one
 * and not the target, and the context is for the content of the popup only.
 */
const props = withDefaults(defineProps<{
  state: PopupState
  popup?: TriggerProps['popup']
  /** `popup` is a slot, which updates by itself. */
  isSlot: boolean
  /** Another one renders the content again. */
  renderCount?: number
}>(), { popup: undefined })

const {
  portal,
  context,
  triggerProps,
  effects,
  targetEle,
  mergedOpen,
  inMotion,
  innerArrow,
  alignedClassName,
  targetWidth,
  targetHeight,
  getAlignInfo,
  setPopupRef,
  triggerAlign,
  onPopupMouseEnter,
  onPopupMouseLeave,
  onVisibleChanged,
  onPrepare,
  onEsc,
} = props.state

useTriggerContextProvider(context)
</script>

<template>
  <Popup
    :ref="setPopupRef"
    :portal="portal"
    :prefix-cls="triggerProps.prefixCls!"
    :popup="popup"
    :renew-count="isSlot ? undefined : effects?.renewCount.value"
    :class-name="classNames(triggerProps.popupClassName, !triggerProps.mobile && alignedClassName)"
    :style="triggerProps.popupStyle"
    :target="targetEle!"
    :z-index="triggerProps.zIndex"
    :open="mergedOpen"
    :keep-dom="inMotion"
    :fresh="triggerProps.fresh"
    :mask="triggerProps.mask"
    :motion="triggerProps.popupMotion"
    :mask-motion="triggerProps.maskMotion"
    :force-render="triggerProps.forceRender"
    :auto-destroy="triggerProps.autoDestroy ?? false"
    :get-popup-container="triggerProps.getPopupContainer"
    :align="getAlignInfo()"
    :arrow="innerArrow ?? undefined"
    :arrow-pos="{ x: effects?.arrowX.value ?? 0, y: effects?.arrowY.value ?? 0 }"
    :ready="effects?.ready.value ?? false"
    :offset-x="effects?.offsetX.value ?? 0"
    :offset-y="effects?.offsetY.value ?? 0"
    :offset-r="effects?.offsetR.value ?? 0"
    :offset-b="effects?.offsetB.value ?? 0"
    :stretch="triggerProps.stretch"
    :target-width="targetWidth / (effects?.scaleX.value ?? 1)"
    :target-height="targetHeight / (effects?.scaleY.value ?? 1)"
    :mobile="triggerProps.mobile"
    @mouse-enter="onPopupMouseEnter"
    @mouse-leave="onPopupMouseLeave"
    @pointer-enter="onPopupMouseEnter"
    @pointer-down-capture="effects?.onPopupPointerDown"
    @click="triggerProps.onPopupClick"
    @esc="onEsc"
    @visible-changed="onVisibleChanged"
    @prepare="onPrepare"
    @align="triggerAlign"
  />
</template>
