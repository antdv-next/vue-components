<script setup lang="ts">
import type { PortalProps } from '@v-c/portal'
import type { DrawerProps } from './inter'
import Portal from '@v-c/portal'
import canUseDom from '@v-c/util/dist/Dom/canUseDom'
import { computed, nextTick, shallowRef, watch } from 'vue'
import { useRefProvide } from './context'
import DrawerPopup from './DrawerPopup.vue'
import { warnCheck } from './util'

defineOptions({ name: 'Drawer', inheritAttrs: false })

const props = withDefaults(defineProps<DrawerProps>(), {
  prefixCls: 'vc-drawer',
  open: undefined,
  placement: 'right',
  autoFocus: true,
  keyboard: true,
  mask: true,
  maskClosable: true,
  destroyOnHidden: false,
  getContainer: undefined,
  focusTriggerAfterClose: undefined,
  push: undefined,
  forceRender: undefined,
  focusTrap: undefined,
  resizable: undefined,
})

const mergedOpen = computed(() => !!props.open)

if (process.env.NODE_ENV !== 'production') {
  warnCheck(props)
}

const animatedVisible = shallowRef(!!(props.forceRender || mergedOpen.value))
const lastActiveRef = shallowRef<HTMLElement | null>(null)
const popupRef = shallowRef<{ panelRef?: HTMLDivElement }>()

const { panel } = useRefProvide((el) => {
  const refTarget = props.panelRef
  if (typeof refTarget === 'function') {
    refTarget(el)
  }
  else if (refTarget && typeof refTarget === 'object' && 'value' in refTarget) {
    refTarget.value = el
  }
})

watch(
  mergedOpen,
  (visible) => {
    if (visible) {
      animatedVisible.value = true
      lastActiveRef.value = canUseDom() ? document.activeElement as HTMLElement : null
    }
  },
  { immediate: true },
)

function internalAfterOpenChange(nextVisible: boolean) {
  nextTick(() => {
    animatedVisible.value = nextVisible
  })
  props.afterOpenChange?.(nextVisible)

  if (!nextVisible && props.focusTriggerAfterClose !== false && lastActiveRef.value) {
    // Already unwrapped, like everything that is exposed
    const panelEl = popupRef.value?.panelRef
    if (panelEl && !panelEl.contains(lastActiveRef.value)) {
      try {
        lastActiveRef.value?.focus?.({ preventScroll: true })
      }
      catch (e) {
        // Do nothing
      }
    }
  }
}

defineExpose({
  panel,
  popupRef,
})

const onEsc: PortalProps['onEsc'] = ({ top, event }) => {
  if (top && props.keyboard) {
    event.stopPropagation()
    props.onClose?.(event)
  }
}

const shouldRender = computed(() => props.forceRender || animatedVisible.value || mergedOpen.value || !props.destroyOnHidden)
</script>

<template>
  <Portal
    v-if="shouldRender"
    :open="mergedOpen || forceRender || animatedVisible"
    :auto-destroy="false"
    :get-container="getContainer"
    :auto-lock="mask !== false && (mergedOpen || animatedVisible)"
    @esc="onEsc"
  >
    <DrawerPopup
      v-bind="$attrs"
      ref="popupRef"
      :prefix-cls="prefixCls ?? 'vc-drawer'"
      :open="mergedOpen"
      :inline="getContainer === false"
      :id="id"
      :placement="placement ?? 'right'"
      :root-class-name="rootClassName"
      :root-style="rootStyle"
      :z-index="zIndex"
      :width="width"
      :height="height"
      :size="size"
      :default-size="defaultSize"
      :max-size="maxSize"
      :resizable="resizable"
      :push="push"
      :auto-focus="autoFocus !== false"
      :focus-trap="focusTrap"
      :mask="mask !== false"
      :mask-closable="maskClosable !== false"
      :mask-class-name="maskClassName"
      :mask-style="maskStyle"
      :mask-motion="maskMotion"
      :motion="motion"
      :class-names="classNames"
      :styles="styles"
      :drawer-render="drawerRender"
      :after-open-change="internalAfterOpenChange"
      :on-close="onClose"
      :on-mouse-enter="onMouseEnter"
      :on-mouse-over="onMouseOver"
      :on-mouse-leave="onMouseLeave"
      :on-click="onClick"
      :on-key-down="onKeyDown"
      :on-key-up="onKeyUp"
    >
      <slot />
    </DrawerPopup>
  </Portal>
</template>
