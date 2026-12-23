<script setup lang="ts">
import type { DropdownProps, DropdownSlots } from './interface'
import { Trigger } from '@v-c/trigger'
import { clsx } from '@v-c/util'
import SlotTarget from '@v-c/util/dist/SlotTarget'
import warning from '@v-c/util/dist/warning'
import { computed, shallowRef, toRef, watchEffect } from 'vue'
import useAccessibility from './hooks/useAccessibility'
import useRenderTarget from './hooks/useRenderTarget'
import Overlay from './Overlay.vue'
import Placements from './placements'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<DropdownProps>(), {
  prefixCls: 'vc-dropdown',
  arrow: false,
  placement: 'bottomLeft',
  placements: () => Placements,
  trigger: () => ['hover'],
  overlay: undefined,
  getPopupContainer: undefined,
  autoDestroy: undefined,
  minOverlayWidthMatchTrigger: undefined,
  alignPoint: undefined,
  open: undefined,
  visible: undefined,
  autoFocus: undefined,
})
const slots = defineSlots<DropdownSlots>()

const triggerOpen = shallowRef<boolean>()
// `open` is the preferred API; `visible` is kept for backward compatibility.
const mergedOpen = computed(() => props.open ?? props.visible ?? triggerOpen.value)

const triggerRef = shallowRef()
const overlayRef = shallowRef()
const childRef = shallowRef()
defineExpose({
  triggerRef,
})

function handleOpenChange(open: boolean) {
  triggerOpen.value = open
  props.onOpenChange?.(open)
  props.onVisibleChange?.(open)
}

useAccessibility({
  open: mergedOpen as any,
  triggerRef: childRef,
  onOpenChange: handleOpenChange,
  autoFocus: toRef(() => props.autoFocus) as any,
  overlayRef,
})

function onClick(e: any) {
  triggerOpen.value = false
  props.onOverlayClick?.(e)
}

if (process.env.NODE_ENV !== 'production') {
  watchEffect(() => {
    warning(
      props.visible === undefined,
      '`visible` is deprecated. Please use `open` instead.',
    )
    warning(
      props.onVisibleChange === undefined,
      '`onVisibleChange` is deprecated. Please use `onOpenChange` instead.',
    )
  })
}

function getMotionName() {
  const { prefixCls, transitionName, animation } = props
  return animation ? `${prefixCls}-${animation}` : transitionName
}

function getMinOverlayWidthMatchTrigger() {
  return props.minOverlayWidthMatchTrigger ?? !props.alignPoint
}

function getOpenClassName() {
  return mergedOpen.value ? props.openClassName ?? `${props.prefixCls}-open` : ''
}

function getHideAction() {
  const { hideAction, trigger } = props
  return !hideAction && trigger?.includes('contextMenu') ? ['click' as const] : hideAction
}

// ========================= Target =========================
const renderTarget = useRenderTarget(slots, getOpenClassName, childRef)

/** For Vapor, where the root is an element, also of a component. */
function onTargetRoot(setRef: (...args: any[]) => void, root: any, key: PropertyKey, exposed?: any) {
  setRef(root, key, exposed)
  childRef.value = typeof exposed?.focus === 'function'
    ? { focus: () => exposed.focus(), $el: root }
    : root
}
</script>

<template>
  <Trigger
    ref="triggerRef"
    :builtin-placements="builtinPlacements ?? placements"
    :mouse-enter-delay="mouseEnterDelay"
    :mouse-leave-delay="mouseLeaveDelay"
    :on-popup-align="onPopupAlign"
    :auto-destroy="autoDestroy"
    :align-point="alignPoint"
    :prefix-cls="prefixCls"
    :popup-class-name="clsx(overlayClassName, arrow && `${prefixCls}-show-arrow`)"
    :popup-style="overlayStyle"
    :action="trigger"
    :show-action="showAction"
    :hide-action="getHideAction()"
    :popup-placement="placement"
    :popup-align="align"
    :popup-motion="{ name: getMotionName() }"
    :popup-visible="mergedOpen"
    :stretch="getMinOverlayWidthMatchTrigger() ? 'minWidth' : ''"
    :on-open-change="handleOpenChange"
    :on-popup-click="onClick"
    :get-popup-container="getPopupContainer"
    v-bind="$attrs"
  >
    <template v-if="renderTarget" #default>
      <component :is="renderTarget()" />
    </template>
    <template v-else #target="{ bind, setRef }">
      <SlotTarget
        :bind="{ ...bind, class: getOpenClassName() }"
        :on-root="(...args) => onTargetRoot(setRef, ...args)"
      >
        <slot />
      </SlotTarget>
    </template>
    <template #popup>
      <Overlay ref="overlayRef" :overlay="overlay" :prefix-cls="prefixCls" :arrow="arrow">
        <template v-if="$slots.overlay" #default>
          <slot name="overlay" />
        </template>
      </Overlay>
    </template>
  </Trigger>
</template>
