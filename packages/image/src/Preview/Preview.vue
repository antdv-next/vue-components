<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { ImgInfo, PreviewProps } from '../interface'
import Portal from '@v-c/portal'
import { clsx } from '@v-c/util'
import canUseDom from '@v-c/util/dist/Dom/canUseDom'
import { useLockFocus } from '@v-c/util/dist/Dom/focus'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { KeyCodeStr } from '@v-c/util/dist/KeyCode'
import { getTransitionProps } from '@v-c/util/dist/utils/transition'
import { computed, nextTick, shallowRef, toRef, useSlots, watch, watchEffect } from 'vue'
import { usePreviewGroupContext } from '../context'
import useImageTransform from '../hooks/useImageTransform'
import useMouseEvent from '../hooks/useMouseEvent'
import useStatus from '../hooks/useStatus'
import useTouchEvent from '../hooks/useTouchEvent'
import { BASE_SCALE_RATIO } from '../previewConfig'
import CloseBtn from './CloseBtn.vue'
import Footer from './Footer.vue'
import PrevNext from './PrevNext.vue'
import useElementNode from './useElementNode'

defineOptions({ name: 'ImagePreview', inheritAttrs: false })

const props = withDefaults(defineProps<PreviewProps>(), {
  movable: true,
  scaleStep: 0.5,
  minScale: 1,
  maxScale: 50,
  motionName: 'fade',
  current: 0,
  count: 1,
  icons: () => ({}),
  open: undefined,
  srcFailed: undefined,
  wheel: undefined,
  getContainer: undefined,
  maskClosable: undefined,
  focusTrap: undefined,
  closeIcon: undefined,
})

const slots = useSlots()
const renderNode = useRenderNode()
const createElementNode = useElementNode()

const imgEl = shallowRef<HTMLImageElement>()
const wrapperRef = shallowRef<HTMLDivElement | null>(null)
let triggerElement: HTMLElement | null = null
const groupContext = usePreviewGroupContext()

const showLeftOrRightSwitches = computed(() => !!groupContext && props.count > 1)
const showOperationsProgress = computed(() => !!groupContext && props.count >= 1)

// ======================== Transform =========================
const enableTransition = shallowRef(true)
watch(enableTransition, async (val) => {
  if (!val) {
    await nextTick()
    enableTransition.value = true
  }
})

const movable = toRef(() => props.movable)
const isOpen = toRef(() => !!props.open)

const { transform, resetTransform, updateTransform, dispatchZoomChange } = useImageTransform(
  imgEl as any,
  toRef(() => props.minScale),
  toRef(() => props.maxScale),
  info => props.onTransform?.(info),
)

const { isMoving, onMouseDown, onWheel } = useMouseEvent(
  imgEl as any,
  movable,
  isOpen,
  toRef(() => props.scaleStep),
  transform as any,
  updateTransform,
  dispatchZoomChange,
  toRef(() => props.wheel ?? true),
)

const { isTouching, onTouchStart, onTouchMove, onTouchEnd } = useTouchEvent(
  imgEl as any,
  movable,
  isOpen,
  toRef(() => props.minScale),
  transform as any,
  updateTransform,
  dispatchZoomChange,
)

// Attach wheel/touch listeners with `passive: true` so the browser does not
// emit `[Violation] Added non-passive event listener to a scroll-blocking ...`.
// None of these handlers call `preventDefault()`, so passive is safe.
watch(imgEl, (el, _old, onCleanup) => {
  if (!el)
    return
  const opts = { passive: true } as AddEventListenerOptions
  el.addEventListener('wheel', onWheel, opts)
  el.addEventListener('touchstart', onTouchStart as EventListener, opts)
  el.addEventListener('touchmove', onTouchMove as EventListener, opts)
  el.addEventListener('touchend', onTouchEnd as EventListener, opts)
  el.addEventListener('touchcancel', onTouchEnd as EventListener, opts)
  onCleanup(() => {
    el.removeEventListener('wheel', onWheel)
    el.removeEventListener('touchstart', onTouchStart as EventListener)
    el.removeEventListener('touchmove', onTouchMove as EventListener)
    el.removeEventListener('touchend', onTouchEnd as EventListener)
    el.removeEventListener('touchcancel', onTouchEnd as EventListener)
  })
})

// ========================= Visible ==========================
const animatedVisible = shallowRef(props.open ?? false)
const portalRender = shallowRef(props.open ?? false)

watch(() => props.open, (open) => {
  if (!open) {
    resetTransform('close')
    return
  }

  if (canUseDom()) {
    triggerElement = document.activeElement as HTMLElement | null
  }
  // Lock scroll until it is closed
  animatedVisible.value = true
  portalRender.value = true
})

function onVisibleChanged(nextVisible: boolean) {
  if (!nextVisible) {
    animatedVisible.value = false
    portalRender.value = false
    triggerElement?.focus?.()
    triggerElement = null
  }
  props.afterOpenChange?.(nextVisible)
}

function onClose() {
  props.onClose?.()
}

function onEsc({ top }: { top: boolean }) {
  if (top) {
    onClose()
  }
}

function onMaskClick() {
  if (props.maskClosable ?? true) {
    onClose()
  }
}

// ========================== Image ===========================
function onDoubleClick(event: MouseEvent) {
  if (!props.open) {
    return
  }

  if (transform.value.scale !== 1) {
    updateTransform({ x: 0, y: 0, scale: 1 }, 'doubleClick')
  }
  else {
    dispatchZoomChange(
      BASE_SCALE_RATIO + props.scaleStep,
      'doubleClick',
      event.clientX,
      event.clientY,
    )
  }
}

const [getImgRef, srcAndOnload] = useStatus({
  src: toRef(props, 'src'),
  fallback: toRef(props, 'fallback'),
  enabled: toRef(props, 'open'),
  failed: toRef(props, 'srcFailed'),
})

function setImgRef(el: HTMLImageElement | null, gone?: HTMLImageElement) {
  // The one that is gone may be told after the one that replaced it
  if (!el && gone && gone !== imgEl.value) {
    return
  }
  imgEl.value = el ?? undefined
  getImgRef(el)
}

// ======================== Operation =========================
function onZoomIn() {
  dispatchZoomChange(BASE_SCALE_RATIO + props.scaleStep, 'zoomIn')
}

function onZoomOut() {
  dispatchZoomChange(BASE_SCALE_RATIO / (BASE_SCALE_RATIO + props.scaleStep), 'zoomOut')
}

function onRotateRight() {
  updateTransform({ rotate: transform.value.rotate + 90 }, 'rotateRight')
}

function onRotateLeft() {
  updateTransform({ rotate: transform.value.rotate - 90 }, 'rotateLeft')
}

function onFlipX() {
  updateTransform({ flipX: !transform.value.flipX }, 'flipX')
}

function onFlipY() {
  updateTransform({ flipY: !transform.value.flipY }, 'flipY')
}

function onReset() {
  resetTransform('reset')
}

function onActive(offset: number) {
  const { current, count } = props
  const nextCurrent = current + offset

  if (nextCurrent >= 0 && nextCurrent <= count - 1) {
    enableTransition.value = false
    resetTransform(offset < 0 ? 'prev' : 'next')
    props.onChange?.(nextCurrent, current)
  }
}

// >>>>> Effect: Keyboard
function onKeyDown(event: KeyboardEvent) {
  if (!props.open) {
    return
  }

  const { key } = event

  if (showLeftOrRightSwitches.value) {
    if (key === KeyCodeStr.ArrowLeft) {
      onActive(-1)
    }
    else if (key === KeyCodeStr.ArrowRight) {
      onActive(1)
    }
  }
}

watchEffect((onCleanup) => {
  if (!canUseDom()) {
    return
  }
  if (props.open) {
    window.addEventListener('keydown', onKeyDown)
  }

  onCleanup(() => {
    window.removeEventListener('keydown', onKeyDown)
  })
})

// =========================== Focus ============================
useLockFocus(
  computed(() => !!((props.focusTrap ?? true) && props.open && portalRender.value)),
  () => wrapperRef.value,
)

// ========================== Render ==========================
const mergedAlt = toRef(() => props.alt ?? props.imgCommonProps?.alt)

const transitionProps = computed(() => ({
  ...getTransitionProps(props.motionName),
  onAfterEnter: () => onVisibleChanged(true),
  onAfterLeave: () => onVisibleChanged(false),
}))

function getRootClass() {
  const { prefixCls } = props
  return clsx(
    prefixCls,
    props.rootClassName,
    props.classNames?.root,
    {
      [`${prefixCls}-movable`]: movable.value,
      [`${prefixCls}-moving`]: isMoving.value,
    },
  )
}

function getRootStyle(attrStyle: any): CSSProperties {
  const { zIndex } = props
  return {
    ...props.styles?.root,
    ...attrStyle,
    ...(zIndex ? { zIndex } : {}),
  }
}

function getBodyStyle(): CSSProperties {
  const { mousePosition } = props
  return {
    ...props.styles?.body,
    ...(mousePosition ? { transformOrigin: `${mousePosition.x}px ${mousePosition.y}px` } : {}),
  }
}

// A new object each time, so that the Virtual DOM calls the render functions again whenever
// the parent has rendered, as they may read what is not reactive.
function getImage(): ImgInfo {
  return {
    url: props.src || '',
    alt: mergedAlt.value || '',
    ...(props.imageInfo as any),
  }
}

function getImgStyle(): CSSProperties {
  const { x, y, scale, flipX, flipY, rotate } = transform.value
  return {
    transform: `translate3d(${x}px, ${y}px, 0) scale3d(${flipX ? '-' : ''}${scale}, ${flipY ? '-' : ''}${scale}, 1) rotate(${rotate}deg)`,
    transitionDuration: (!enableTransition.value || isTouching.value) ? '0s' : undefined,
  }
}

function getImgProps() {
  return {
    ...props.imgCommonProps,
    src: srcAndOnload.value.src,
    width: props.width,
    height: props.height,
    class: `${props.prefixCls}-img`,
    alt: mergedAlt.value,
    onLoad: srcAndOnload.value.onLoad,
    style: getImgStyle(),
    onMousedown: onMouseDown,
    onDblclick: onDoubleClick,
  }
}

// Getters, as in Vapor a render function runs again for all that it has read
const imageRenderInfo = {
  get transform() { return transform.value },
  get image() { return getImage() },
}
if (groupContext) {
  Object.defineProperty(imageRenderInfo, 'current', { enumerable: true, get: () => props.current })
}

function renderImage() {
  const imgNode = createElementNode({ tag: 'img', getProps: getImgProps, setNode: setImgRef })
  return props.imageRender ? props.imageRender(imgNode, imageRenderInfo) : imgNode
}

function getCloseIcon() {
  const { closeIcon, icons } = props
  return closeIcon === true ? icons.close : (closeIcon || icons.close)
}
</script>

<template>
  <Portal
    :open="open || animatedVisible || portalRender"
    :get-container="getContainer"
    :auto-lock="open || animatedVisible"
    :on-esc="onEsc"
  >
    <Transition v-bind="transitionProps">
      <div
        v-if="portalRender && open"
        ref="wrapperRef"
        :class="getRootClass()"
        :style="getRootStyle($attrs.style)"
        role="dialog"
        aria-modal="true"
        :aria-label="mergedAlt"
        :tabindex="-1"
      >
        <div :class="clsx(`${prefixCls}-mask`, classNames?.mask)" :style="styles?.mask" @click="onMaskClick" />
        <div :class="clsx(`${prefixCls}-body`, classNames?.body)" :style="getBodyStyle()">
          <component :is="renderNode(renderImage)" />
        </div>
        <CloseBtn
          v-if="closeIcon !== false && closeIcon !== null"
          :prefix-cls="prefixCls"
          :icon="getCloseIcon()"
          :on-click="onClose"
          :class-name="classNames?.close"
          :style="styles?.close"
        />
        <PrevNext
          v-if="showLeftOrRightSwitches"
          :prefix-cls="prefixCls"
          :current="current"
          :count="count"
          :icons="icons"
          :on-active="onActive"
        />
        <Footer
          :prefix-cls="prefixCls"
          :show-progress="showOperationsProgress"
          :current="current"
          :count="count"
          :show-switch="showLeftOrRightSwitches"
          :class-names="(classNames ?? {})"
          :styles="(styles ?? {})"
          :image="getImage()"
          :transform="transform"
          :icons="icons"
          :count-render="countRender"
          :actions-render="actionsRender === undefined ? slots.actionsRender : actionsRender"
          :scale="transform.scale"
          :min-scale="minScale"
          :max-scale="maxScale"
          :on-active="onActive"
          :on-flip-y="onFlipY"
          :on-flip-x="onFlipX"
          :on-rotate-left="onRotateLeft"
          :on-rotate-right="onRotateRight"
          :on-zoom-out="onZoomOut"
          :on-zoom-in="onZoomIn"
          :on-close="onClose"
          :on-reset="onReset"
        />
      </div>
    </Transition>
  </Portal>
</template>
