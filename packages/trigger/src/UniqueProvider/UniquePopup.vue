<script setup lang="ts">
import type { ResizeObserverProps } from '@v-c/resize-observer'
import type { ComputedRef, Ref } from 'vue'
import type { TriggerContextProps, UniqueShowOptions } from '../context'
import type { AlignType } from '../interface'
import Portal from '@v-c/portal'
import { classNames } from '@v-c/util'
import { shallowRef } from 'vue'
import { useTriggerContextProvider } from '../context'
import Popup from '../Popup'
import UniqueContainer from './UniqueContainer.vue'

/** What the provider hands over once. */
interface UniquePopupState {
  context: Ref<TriggerContextProps>
  mergedOptions: ComputedRef<UniqueShowOptions | undefined>
  open: Ref<boolean>
  ready: Ref<boolean>
  offsetX: Ref<number>
  offsetY: Ref<number>
  offsetR: Ref<number>
  offsetB: Ref<number>
  arrowX: Ref<number>
  arrowY: Ref<number>
  alignInfo: Ref<AlignType>
  alignedClassName: Ref<string>
  setPopupRef: (node: any) => void
  triggerAlign: VoidFunction
  onVisibleChanged: (visible: boolean) => void
  onPrepare: (element?: Element) => Promise<void>
}

// Own component, so a popup change (align, options) never re-renders the
// provider's children. The triggers among them would push new options again
// and loop.
const props = defineProps<{ state: UniquePopupState }>()

const {
  context,
  mergedOptions,
  open,
  ready,
  offsetX,
  offsetY,
  offsetR,
  offsetB,
  arrowX,
  arrowY,
  alignInfo,
  alignedClassName,
  setPopupRef,
  triggerAlign,
  onVisibleChanged,
  onPrepare,
} = props.state

useTriggerContextProvider(context)

const popupSize = shallowRef<{ width: number, height: number }>()
const onResize: ResizeObserverProps['onResize'] = (size) => {
  popupSize.value = {
    width: size.offsetWidth,
    height: size.offsetHeight,
  }
}
</script>

<template>
  <Popup
    v-if="mergedOptions"
    :ref="setPopupRef"
    :portal="Portal"
    :prefix-cls="mergedOptions.prefixCls!"
    :popup="mergedOptions.popup"
    :class-name="classNames(
      mergedOptions.popupClassName,
      alignedClassName,
      `${mergedOptions.prefixCls}-unique-controlled`,
    )"
    :style="mergedOptions.popupStyle"
    :target="mergedOptions.target"
    :open="open"
    keep-dom
    fresh
    :auto-destroy="false"
    :ready="ready"
    :offset-x="offsetX"
    :offset-y="offsetY"
    :offset-r="offsetR"
    :offset-b="offsetB"
    :arrow-pos="{ x: arrowX, y: arrowY }"
    :align="alignInfo"
    :z-index="mergedOptions.zIndex"
    :mask="mergedOptions.mask"
    :arrow="mergedOptions.arrow"
    :motion="mergedOptions.popupMotion"
    :mask-motion="mergedOptions.maskMotion"
    :get-popup-container="mergedOptions.getPopupContainer"
    @esc="mergedOptions.onEsc"
    @visible-changed="onVisibleChanged"
    @align="triggerAlign"
    @prepare="onPrepare"
    @resize="onResize"
  >
    <UniqueContainer
      :prefix-cls="mergedOptions.prefixCls!"
      :is-mobile="false"
      :ready="ready"
      :open="open"
      :align="alignInfo"
      :offset-x="offsetX"
      :offset-y="offsetY"
      :offset-r="offsetR"
      :offset-b="offsetB"
      :arrow-pos="{ x: arrowX, y: arrowY }"
      :popup-size="popupSize"
      :motion="mergedOptions.popupMotion"
      :unique-container-class-name="classNames(mergedOptions.uniqueContainerClassName, alignedClassName)"
      :unique-container-style="mergedOptions.uniqueContainerStyle"
    />
  </Popup>
</template>
