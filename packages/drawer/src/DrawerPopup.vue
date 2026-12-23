<script setup lang="ts">
import type { CSSProperties, TransitionProps } from 'vue'
import type { DrawerPopupProps } from './inter'
import { clsx } from '@v-c/util'
import useAfterMotion from '@v-c/util/dist/hooks/useAfterMotion'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { toPropsRefs } from '@v-c/util/dist/props-util'
import { getTransitionProps } from '@v-c/util/dist/utils/transition'
import { computed, onBeforeUnmount, shallowRef, watch } from 'vue'
import { useDrawerContext, useDrawerProvide } from './context'
import DrawerPanel from './DrawerPanel.vue'
import DrawerRender from './DrawerRender'
import useDrag from './hooks/useDrag'
import useFocusable from './hooks/useFocusable'
import { parseWidthHeight } from './util'

defineOptions({ name: 'DrawerPopup', inheritAttrs: false })

const props = withDefaults(defineProps<DrawerPopupProps>(), {
  open: undefined,
  inline: undefined,
  push: undefined,
  forceRender: undefined,
  autoFocus: undefined,
  focusTrap: undefined,
  keyboard: undefined,
  mask: undefined,
  maskClosable: undefined,
  resizable: undefined,
})

// ================================ Refs ================================
const panelRef = shallowRef<HTMLDivElement>()

const {
  open: openRef,
  autoFocus: autoFocusRef,
  placement: placementRef,
  push: pushRef,
  maxSize: maxSizeRef,
  focusTrap: focusTrapRef,
  mask: maskRef,
} = toPropsRefs(
  props,
  'open',
  'autoFocus',
  'push',
  'placement',
  'maxSize',
  'focusTrap',
  'mask',
)

defineExpose({
  panelRef,
})

// ========================= Focusable ==========================
useFocusable(() => panelRef.value as any, openRef, autoFocusRef, focusTrapRef, maskRef)
// ============================ Push ============================
const pushed = shallowRef(false)

const parentContext = useDrawerContext()

// Merge push distance
const pushConfig = computed(() => {
  if (typeof pushRef.value === 'boolean') {
    return pushRef.value ? {} : { distance: 0 }
  }
  else {
    return pushRef.value || {}
  }
})

const pushDistance = computed(() => pushConfig.value?.distance ?? parentContext.value?.pushDistance ?? 180)
const mergedContext = computed(() => {
  return {
    pushDistance: pushDistance.value,
    push: () => {
      pushed.value = true
    },
    pull: () => {
      pushed.value = false
    },
  }
})
useDrawerProvide(mergedContext)

// ========================= ScrollLock =========================
// Tell parent to push
watch(openRef, () => {
  if (openRef.value) {
    parentContext?.value?.push?.()
  }
  else {
    parentContext.value?.pull?.()
  }
}, {
  immediate: true,
})

onBeforeUnmount(() => {
  parentContext.value?.pull?.()
})

// ============================ Size ============================
const currentSize = shallowRef<number>()

const isHorizontal = computed(() => props.placement === 'left' || props.placement === 'right')

// Aggregate size logic with backward compatibility using useMemo
const mergedSize = computed(() => {
  const legacySize = isHorizontal.value ? props.width : props.height
  const nextMergedSize = props.size ?? legacySize ?? currentSize.value ?? props.defaultSize ?? (isHorizontal.value ? 378 : undefined)
  return parseWidthHeight(nextMergedSize)
})

// >>> Style
const wrapperStyle = computed<CSSProperties>(() => {
  const nextWrapperStyle: CSSProperties = {}
  if (pushed.value && pushDistance.value) {
    switch (props.placement) {
      case 'top':
        nextWrapperStyle.transform = `translateY(${pushDistance.value}px)`
        break
      case 'bottom':
        nextWrapperStyle.transform = `translateY(${-pushDistance.value}px)`
        break
      case 'left':
        nextWrapperStyle.transform = `translateX(${pushDistance.value}px)`
        break
      default:
        nextWrapperStyle.transform = `translateX(${-pushDistance.value}px)`
        break
    }
  }
  const size = mergedSize.value
  nextWrapperStyle[isHorizontal.value ? 'width' : 'height'] = typeof size === 'number' ? `${size}px` : size
  return nextWrapperStyle
})

// =========================== Resize ===========================
const wrapperRef = shallowRef<HTMLDivElement>()
const resizeConfig = computed(() => typeof props.resizable === 'object' ? props.resizable : {})

function onInternalResize(size: number) {
  currentSize.value = size
  resizeConfig.value?.onResize?.(size)
}
const { dragElementProps, isDragging } = useDrag({
  prefixCls: computed(() => `${props.prefixCls}-resizable`),
  direction: placementRef as any,
  className: computed(() => props.classNames?.dragger),
  style: computed(() => props.styles?.dragger),
  maxSize: maxSizeRef,
  containerRef: wrapperRef,
  currentSize: mergedSize,
  onResize: onInternalResize,
  onResizeStart: size => resizeConfig.value?.onResizeStart?.(size),
  onResizeEnd: size => resizeConfig.value?.onResizeEnd?.(size),
})

// ============================ Mask ============================
function onMaskClose(e: MouseEvent) {
  if (props.maskClosable && props.open) {
    props.onClose?.(e)
  }
}

// =========================== Motion ===========================
const shown = useAfterMotion(() => props.open)

/**
 * Everything here is changed by `v-show`. Without `persisted`, the hooks also run when an
 * element is created, even if it is hidden.
 */
const maskMotionProps = computed<TransitionProps>(() => ({
  ...getTransitionProps(props.maskMotion?.name, props.maskMotion),
  persisted: true,
}))

function callHook(hook: TransitionProps['onAfterEnter'], element: Element) {
  [hook].flat().forEach(fn => fn?.(element))
}

const panelMotionProps = computed<TransitionProps>(() => {
  const { motion, placement } = props
  const motionProps = typeof motion === 'function' ? motion(placement) : motion
  const transitionProps = getTransitionProps(motionProps?.name, motionProps)
  return {
    ...transitionProps,
    persisted: true,
    onAfterEnter: (element) => {
      callHook(transitionProps.onAfterEnter, element)
      props.afterOpenChange?.(true)
    },
    onAfterLeave: (element) => {
      callHook(transitionProps.onAfterLeave, element)
      props.afterOpenChange?.(false)
    },
  }
})
</script>

<template>
  <div
    ref="panelRef"
    :class="clsx(
      prefixCls,
      `${prefixCls}-${placement}`,
      rootClassName,
      {
        [`${prefixCls}-open`]: open,
        [`${prefixCls}-inline`]: inline,
      },
    )"
    :style="zIndex ? { ...rootStyle, zIndex } : rootStyle"
    tabindex="-1"
  >
    <Transition v-if="mask" v-bind="maskMotionProps">
      <div
        v-show="shown"
        :class="clsx(`${prefixCls}-mask`, classNames?.mask, maskClassName)"
        :style="[maskStyle, styles?.mask]"
        @click="onMaskClose"
      />
    </Transition>
    <Transition v-bind="panelMotionProps">
      <div
        v-show="shown"
        ref="wrapperRef"
        :class="clsx(
          `${prefixCls}-content-wrapper`,
          isDragging && `${prefixCls}-content-wrapper-dragging`,
          classNames?.wrapper,
        )"
        :style="[wrapperStyle, styles?.wrapper]"
        v-bind="pickAttrs($attrs, { data: true })"
      >
        <div v-if="resizable" v-bind="dragElementProps" />
        <DrawerRender :render="drawerRender">
          <DrawerPanel
            v-bind="$attrs"
            :id="id"
            :prefix-cls="prefixCls"
            :class="classNames?.section"
            :style="styles?.section"
            :on-mouse-enter="onMouseEnter"
            :on-mouse-over="onMouseOver"
            :on-mouse-leave="onMouseLeave"
            :on-click="onClick"
            :on-key-down="onKeyDown"
            :on-key-up="onKeyUp"
          >
            <slot />
          </DrawerPanel>
        </DrawerRender>
      </div>
    </Transition>
  </div>
</template>
