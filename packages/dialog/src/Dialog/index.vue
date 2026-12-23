<script setup lang="ts">
import type { IDialogPropTypes } from '../IDialogPropTypes'
import type { ContentRef } from './Content/interface'
import { warning } from '@v-c/util'
import contains from '@v-c/util/dist/Dom/contains'
import { computed, nextTick, shallowRef, useId, watch } from 'vue'
import { getMotionName } from '../util'
import Content from './Content/index.vue'
import Mask from './Mask.vue'

defineOptions({ name: 'Dialog' })

const props = withDefaults(defineProps<IDialogPropTypes>(), {
  keyboard: undefined,
  children: undefined,
  destroyOnHidden: undefined,
  title: undefined,
  footer: undefined,
  getContainer: undefined,
  closeIcon: undefined,
  focusTrap: undefined,
  scrollLock: undefined,
  prefixCls: 'vc-dialog',
  visible: false,
  focusTriggerAfterClose: true,
  closable: true,
  mask: true,
  maskClosable: true,
  forceRender: false,
})

if (process.env.NODE_ENV !== 'production') {
  (['wrapStyle', 'bodyStyle', 'maskStyle'] as const).forEach((prop) => {
    warning(!props[prop], `${prop} is deprecated, please use styles instead.`)
  })
  if (props.wrapClassName) {
    warning(false, `wrapClassName is deprecated, please use classNames instead.`)
  }
}

const lastOutSideActiveElementRef = shallowRef<HTMLDivElement | null>(null)
const wrapperRef = shallowRef<HTMLDivElement>()
const contentRef = shallowRef<ContentRef>()
const animatedVisible = shallowRef(props.visible)
const isFixedPos = shallowRef(false)
// ========================== Init ==========================
const ariaId = useId()

const motionName = computed(() => getMotionName(props.prefixCls, props.transitionName, props.animation))

function saveLastOutSideActiveElementRef() {
  if (!contains(wrapperRef.value, document.activeElement as any)) {
    lastOutSideActiveElementRef.value = document.activeElement as HTMLDivElement
  }
}

function focusDialogContent() {
  if (!contains(wrapperRef.value, document.activeElement as any)) {
    contentRef.value?.focus?.()
  }
}

// ========================= Events =========================
function onDialogVisibleChanged(newVisible: boolean) {
  // Try to focus
  if (newVisible) {
    focusDialogContent()
  }
  else {
    const _animatedVisible = animatedVisible.value
    // Clean up scroll bar & focus back
    animatedVisible.value = false

    if (props.mask && lastOutSideActiveElementRef.value && props.focusTriggerAfterClose) {
      try {
        lastOutSideActiveElementRef.value?.focus?.({ preventScroll: true })
      }
      catch (e) {
        // Do nothing
      }
      lastOutSideActiveElementRef.value = null
    }

    // Trigger afterClose only when change visible from true to false
    if (_animatedVisible) {
      props.afterClose?.()
    }
  }

  props.afterOpenChange?.(newVisible)
}

function onInternalClose(e: any) {
  props.onClose?.(e)
}

// >>> Content
let mouseDownOnMask = false

// >>> Wrapper
// Close only when element not on dialog
function onWrapperClick(e: MouseEvent) {
  if (props.maskClosable && wrapperRef.value === e.target && mouseDownOnMask) {
    onInternalClose(e)
  }
}

function onWrapperMouseDown(e: MouseEvent) {
  mouseDownOnMask = e.target === wrapperRef.value
}

// ========================= Effect =========================
watch(
  () => props.visible,
  () => {
    if (props.visible) {
      mouseDownOnMask = false
      animatedVisible.value = true
      saveLastOutSideActiveElementRef()
      nextTick(() => {
        const wrapEl = wrapperRef.value
        if (wrapEl) {
          const computedStyle = getComputedStyle(wrapEl)
          isFixedPos.value = computedStyle.position === 'fixed'
        }
      })

      if (!motionName.value) {
        nextTick(() => {
          onDialogVisibleChanged(true)
        })
      }
    }
    else if (animatedVisible.value && !motionName.value) {
      onDialogVisibleChanged(false)
    }
  },
  {
    immediate: true,
  },
)
</script>

<template>
  <div :class="[`${prefixCls}-root`, rootClassName]" :style="rootStyle">
    <Mask
      :prefix-cls="prefixCls"
      :visible="!!(mask && visible)"
      :motion-name="getMotionName(prefixCls, maskTransitionName, maskAnimation)"
      :style="{ zIndex, ...maskStyle, ...styles?.mask }"
      :mask-props="maskProps"
      :class-name="classNames?.mask"
    />
    <div
      ref="wrapperRef"
      :class="[`${prefixCls}-wrap`, wrapClassName, classNames?.wrapper]"
      :style="{ zIndex, ...wrapStyle, ...styles?.wrapper, display: animatedVisible ? undefined : 'none' }"
      @click="onWrapperClick"
      @mousedown="onWrapperMouseDown"
      v-bind="wrapProps"
    >
      <Content
        ref="contentRef"
        :prefix-cls="prefixCls"
        :class-name="className"
        :style="style"
        :visible="!!visible"
        :force-render="forceRender"
        :destroy-on-hidden="destroyOnHidden"
        :width="width"
        :height="height"
        :title="title"
        :footer="footer"
        :closable="closable"
        :close-icon="closeIcon"
        :class-names="classNames"
        :styles="styles"
        :body-style="bodyStyle"
        :body-props="bodyProps"
        :modal-render="modalRender"
        :mouse-position="mousePosition"
        :focus-trap="focusTrap"
        :aria-id="ariaId"
        :is-fixed-pos="isFixedPos"
        :motion-name="motionName"
        :on-close="onInternalClose"
        :on-visible-changed="onDialogVisibleChanged"
      >
        <slot />
      </Content>
    </div>
  </div>
</template>
