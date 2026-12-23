<script setup lang="ts">
import type { PortalProps } from '@v-c/portal'
import type { IDialogPropTypes } from './IDialogPropTypes'
import Portal from '@v-c/portal'
import { computed, shallowRef, watch } from 'vue'
import { useRefProvide } from './context'
import Dialog from './Dialog/index.vue'

// `Portal` has no element that attributes could go to
defineOptions({ name: 'Dialog', inheritAttrs: false })

const props = withDefaults(defineProps<IDialogPropTypes>(), {
  children: undefined,
  visible: undefined,
  title: undefined,
  footer: undefined,
  focusTrap: undefined,
  scrollLock: undefined,
  getContainer: undefined,
  closeIcon: undefined,
  prefixCls: 'vc-dialog',
  keyboard: true,
  focusTriggerAfterClose: true,
  closable: true,
  mask: true,
  maskClosable: true,
  destroyOnHidden: false,
  forceRender: false,
})

// fix issue #10656
/*
 * getContainer remarks
 * Custom container should not be return, because in the Portal component, it will remove the
 * return container element here, if the custom container is the only child of it's component,
 * like issue #10656, It will has a conflict with removeChild method in react-dom.
 * So here should add a child (div element) to custom container.
 * */

const animatedVisible = shallowRef(false)
useRefProvide(props)

const onEsc: PortalProps['onEsc'] = ({ top, event }) => {
  if (top && props.keyboard) {
    event.stopPropagation()
    props.onClose?.(event)
  }
}

watch(
  () => props.visible,
  () => {
    if (props.visible) {
      animatedVisible.value = true
    }
  },
  {
    immediate: true,
  },
)

function onAfterClose() {
  const { closable } = props
  const closableObj = closable && typeof closable === 'object' ? closable : {}
  closableObj.afterClose?.()
  props.afterClose?.()
  animatedVisible.value = false
}

// Destroy on close will remove wrapped div
const shouldRender = computed(() => props.forceRender || !props.destroyOnHidden || animatedVisible.value)
</script>

<template>
  <Portal
    v-if="shouldRender"
    :open="visible || forceRender || animatedVisible"
    :auto-destroy="false"
    :get-container="getContainer"
    :auto-lock="scrollLock !== false && (visible || animatedVisible)"
    @esc="onEsc"
  >
    <Dialog
      :prefix-cls="prefixCls"
      :class-name="className"
      :style="style"
      :root-class-name="rootClassName"
      :root-style="rootStyle"
      :visible="visible"
      :force-render="forceRender"
      :destroy-on-hidden="destroyOnHidden"
      :z-index="zIndex"
      :width="width"
      :height="height"
      :title="title"
      :footer="footer"
      :closable="closable"
      :close-icon="closeIcon"
      :class-names="classNames"
      :styles="styles"
      :mask="mask"
      :mask-closable="maskClosable"
      :mask-style="maskStyle"
      :mask-props="maskProps"
      :wrap-class-name="wrapClassName"
      :wrap-style="wrapStyle"
      :wrap-props="wrapProps"
      :body-style="bodyStyle"
      :body-props="bodyProps"
      :transition-name="transitionName"
      :animation="animation"
      :mask-transition-name="maskTransitionName"
      :mask-animation="maskAnimation"
      :mouse-position="mousePosition"
      :modal-render="modalRender"
      :focus-trigger-after-close="focusTriggerAfterClose"
      :focus-trap="focusTrap"
      :on-close="onClose"
      :after-close="onAfterClose"
      :after-open-change="afterOpenChange"
    >
      <slot />
    </Dialog>
  </Portal>
</template>
