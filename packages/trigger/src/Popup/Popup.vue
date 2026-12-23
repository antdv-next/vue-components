<script setup lang="ts">
import type { ResizeObserverProps } from '@v-c/resize-observer'
import type { CSSProperties } from 'vue'
import type { PopupProps } from './interface'
import { useResizeObserver } from '@v-c/resize-observer'
import { classNames } from '@v-c/util'
import { useFocusBoundary } from '@v-c/util/dist/Dom/focusBoundary'
import useAfterMotion from '@v-c/util/dist/hooks/useAfterMotion'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { toPropsRefs } from '@v-c/util/dist/props-util'
import { getTransitionProps } from '@v-c/util/dist/utils/transition'
import { computed, nextTick, shallowRef, watchEffect } from 'vue'
import useOffsetStyle from '../hooks/useOffsetStyle'
import Arrow from './Arrow.vue'
import Mask from './Mask.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<PopupProps>(), {
  popup: undefined,
  autoDestroy: true,
  mask: undefined,
  arrow: undefined,
  fresh: undefined,
  forceRender: undefined,
  getPopupContainer: undefined,
})

const renderNode = useRenderNode()
const focusBoundary = useFocusBoundary()

// We can not remove holder only when motion finished.
const isNodeVisible = computed(() => props.open || props.keepDom)

// ========================= Mobile =========================
const isMobile = computed(() => !!props.mobile)

// ======================= Container ========================
function getPopupContainerNeedParams() {
  return typeof props.getPopupContainer === 'function' && props.getPopupContainer.length > 0
}

const show = shallowRef(!getPopupContainerNeedParams())

// Delay to show since `getPopupContainer` need target element
if (!show.value) {
  nextTick(() => {
    show.value = !!props.target
  })
}

function getContainer() {
  const { getPopupContainer } = props
  return getPopupContainer && (() => getPopupContainer(props.target))
}

// ========================= Resize =========================
const onInternalResize: ResizeObserverProps['onResize'] = (size, element) => {
  props.onResize?.(size, element)
  props.onAlign?.()
}

// ========================= Styles =========================
const refs = toPropsRefs(
  props,
  'offsetX',
  'offsetB',
  'offsetY',
  'offsetR',
  'ready',
  'open',
  'align',
)
const offsetStyle = useOffsetStyle(
  isMobile,
  refs.ready,
  refs.open,
  refs.align,
  refs.offsetR,
  refs.offsetB,
  refs.offsetX,
  refs.offsetY,
)

// >>>>> Misc
const miscStyle = computed(() => {
  const { stretch, targetHeight, targetWidth } = props
  const style: CSSProperties = {}
  if (stretch) {
    if (stretch.includes('height') && targetHeight) {
      style.height = `${targetHeight}px`
    }
    else if (stretch.includes('minHeight') && targetHeight) {
      style.minHeight = `${targetHeight}px`
    }
    if (stretch.includes('width') && targetWidth) {
      style.width = `${targetWidth}px`
    }
    else if (stretch.includes('minWidth') && targetWidth) {
      style.minWidth = `${targetWidth}px`
    }
  }
  if (!props.open) {
    style.pointerEvents = 'none'
  }
  return style
})

const mergedStyle = computed<any[]>(() => [
  {
    '--arrow-x': `${props.arrowPos.x || 0}px`,
    '--arrow-y': `${props.arrowPos.y || 0}px`,
  },
  offsetStyle.value,
  miscStyle.value,
  {
    boxSizing: 'border-box',
    zIndex: props.zIndex,
  },
  props.style,
])

// ========================= Motion =========================
const mergedMask = computed(() => props.mobile ? props.mobile.mask : props.mask)
const mergedMaskMotion = computed(() => props.mobile ? props.mobile.maskMotion : props.maskMotion)

const shown = useAfterMotion(() => props.open)

const mergedTransitionProps = computed(() => {
  const mergedPopupMotion = props.mobile ? props.mobile.motion : props.motion
  const popupMotionName = (mergedPopupMotion as any)?.name ?? (mergedPopupMotion as any)?.motionName
  const baseTransitionProps: any = popupMotionName
    ? getTransitionProps(popupMotionName, mergedPopupMotion)
    : {
        appear: true,
        ...(mergedPopupMotion || {}),
      }

  const onAfterShow = (hook: ((element: Element) => void) | undefined, element: Element) => {
    hook?.(element)

    requestAnimationFrame(() => {
      // The popup may already be toggling closed again (rapid open/close).
      // Let the pending leave motion own the bookkeeping — clearing
      // `inMotion` here would make re-align measure the mid-leave
      // transform.
      if (props.open) {
        props.onVisibleChanged?.(true)
      }
    })
  }

  return {
    appear: true,
    ...baseTransitionProps,
    // For `v-show`, or the hooks run when the element is created as well. The compiler of
    // the Virtual DOM adds it in development only.
    persisted: true,
    onBeforeEnter: (element: Element) => {
      props.onPrepare?.(element)
      baseTransitionProps.onBeforeEnter?.(element)
    },
    onBeforeAppear: (element: Element) => {
      props.onPrepare?.(element)
      ;(baseTransitionProps.onBeforeAppear ?? baseTransitionProps.onBeforeEnter)?.(element)
    },
    onAfterEnter: (element: Element) => onAfterShow(baseTransitionProps.onAfterEnter, element),
    onAfterAppear: (element: Element) =>
      onAfterShow(baseTransitionProps.onAfterAppear ?? baseTransitionProps.onAfterEnter, element),
    onAfterLeave: (element: Element) => {
      baseTransitionProps.onAfterLeave?.(element)
      props.onVisibleChanged?.(false)
    },
  }
})

// ======================= Focus Boundary =======================
const popupElementRef = shallowRef<HTMLDivElement>()
watchEffect((onCleanup) => {
  if (props.open && popupElementRef.value && focusBoundary?.registerAllowedElement) {
    onCleanup(focusBoundary.registerAllowedElement(popupElementRef.value))
  }
})
defineExpose({
  getElement: () => popupElementRef.value,
  nativeElement: popupElementRef,
})
useResizeObserver(refs.open, popupElementRef, onInternalResize)

// ======================== Content =========================
function renderPopup() {
  // Read only to render the content again
  const { popup, renewCount: _renewCount } = props
  return renderNode(popup)
}
</script>

<template>
  <component
    :is="portal"
    v-if="show"
    :open="forceRender || isNodeVisible"
    :get-container="getContainer()"
    :auto-destroy="autoDestroy"
    @esc="onEsc"
  >
    <Mask
      :prefix-cls="prefixCls"
      :open="open"
      :z-index="zIndex"
      :mask="mergedMask"
      :motion="mergedMaskMotion"
      :mobile="isMobile"
    />

    <Transition v-bind="mergedTransitionProps">
      <div
        v-show="shown"
        ref="popupElementRef"
        :class="classNames(prefixCls, $attrs.class as string, className, isMobile && `${prefixCls}-mobile`)"
        :style="mergedStyle"
        @mouseenter="onMouseEnter?.($event)"
        @mouseleave="onMouseLeave?.($event)"
        @pointerenter="onPointerEnter?.($event)"
        @click="onClick?.($event)"
        @pointerdown.capture="onPointerDownCapture?.($event)"
      >
        <Arrow
          v-if="arrow"
          :prefix-cls="prefixCls"
          :arrow="arrow === true ? {} : arrow"
          :arrow-pos="arrowPos"
          :align="align!"
        />

        <component :is="renderPopup()" />
      </div>
    </Transition>
    <slot />
  </component>
</template>
