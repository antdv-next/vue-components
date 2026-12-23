<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { NoticeClassNames, NotificationProgressProps, NotificationProps } from './interface'
import { clsx, isNonNullable, isVueRenderable } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed, onBeforeUnmount, ref, shallowRef, toRaw, toRef, useAttrs, watch } from 'vue'
import useClosable from './hooks/useClosable'
import useNoticeTimer from './hooks/useNoticeTimer'
import DefaultProgress from './Progress.vue'

defineOptions({ name: 'Notification', inheritAttrs: false })

const props = withDefaults(defineProps<NotificationProps>(), {
  title: undefined,
  description: undefined,
  icon: undefined,
  actions: undefined,
  closable: undefined,
  stackInThreshold: undefined,
  duration: undefined,
  showProgress: undefined,
  hovering: undefined,
  pauseOnHover: undefined,
})

const attrs = useAttrs()
const renderNode = useRenderNode()

// For what is only read to render, which the Virtual DOM does for every changed prop anyway.
// In Vapor there is nothing raw. A function, as the template would ask the props if they are a ref.
const rawProps = toRaw(props)
const getProps = () => rawProps

const nodeRef = ref<HTMLDivElement | null>(null)
const percent = shallowRef(0)
const hovering = shallowRef(false)

defineExpose({
  nativeElement: nodeRef,
})

// ========================= Close ==========================
const [closableConfig, closeBtnAriaProps] = useClosable(() => props.closable)

function onInternalClose() {
  closableConfig.value.onClose?.()
  props.onClose?.()
}

// ======================== Duration ========================
const mergedDuration = toRef(() => props.duration === undefined ? 4.5 : props.duration)
const [onResume, onPause] = useNoticeTimer(
  mergedDuration,
  onInternalClose,
  (next) => {
    percent.value = next
  },
  () => props.times,
)

// Sync pause/resume to forced and local hover. Also re-sync after a duration
// change, which restarts the timer even while the notice is hovered.
watch(
  [() => (props.pauseOnHover ?? true) && (!!props.hovering || hovering.value), mergedDuration],
  ([isPaused]) => {
    if (isPaused) {
      onPause()
    }
    else {
      onResume()
    }
  },
  // Run after the timer's own duration watchers have reset it.
  { immediate: true, flush: 'post' },
)

// Cache offset/notificationIndex so transitions still have a value
// even when the controlling list omits them temporarily.
const mergedOffset = computed<number | undefined>(prev => props.offset ?? prev)
const mergedIndex = computed<number | undefined>(prev => props.notificationIndex ?? prev)

// ======================== Hover ==========================
function onInternalMouseEnter(e: MouseEvent) {
  hovering.value = true
  if ((props.pauseOnHover ?? true)) {
    onPause()
  }
  props.onMouseEnter?.(e)
  ;(props.props?.onMouseenter as any)?.(e)
}

function onInternalMouseLeave(e?: MouseEvent) {
  hovering.value = false
  const pauseOnHover = props.pauseOnHover ?? true
  if (pauseOnHover && !props.hovering) {
    onResume()
  }
  props.onMouseLeave?.(e)
  ;(props.props?.onMouseleave as any)?.(e)
}

// A hovered notice that unmounts never fires mouseleave, so release the hover here.
onBeforeUnmount(() => {
  if (hovering.value) {
    onInternalMouseLeave()
  }
})

function onInternalClick(e: MouseEvent) {
  // A list once Vue has merged several listeners, e.g. of a parent and `cloneVNode`
  for (const onClick of [props.onClick].flat()) {
    onClick?.(e)
  }
}

function onInternalCloseClick(e: MouseEvent) {
  e.preventDefault()
  e.stopPropagation()
  onInternalClose()
}

// ======================== Content =========================
const getPrefixCls = () => `${rawProps.prefixCls}-notice`

const hasSection = () => isNonNullable(rawProps.title) && isNonNullable(rawProps.description)

function getPartClass(part: keyof NoticeClassNames) {
  const customClass = rawProps.classNames?.[part]
  const className = `${getPrefixCls()}-${part}`
  return customClass ? clsx(className, customClass) : className
}

// ======================== Progress ========================
function hasProgress() {
  const { showProgress, duration } = rawProps
  return showProgress && typeof duration === 'number' && duration > 0
}

/** Changes every frame, so read it only when it is shown. */
function getProgressProps(): NotificationProgressProps {
  return {
    className: getPartClass('progress'),
    percent: 100 - Math.min(Math.max(percent.value * 100, 0), 100),
    style: props.styles?.progress,
  }
}

// ========================= Render =========================
// `props` in the template would be the one of this component
const getRootProps = () => rawProps.props

function getClass() {
  const { className, classNames, stackInThreshold } = rawProps
  const noticePrefixCls = getPrefixCls()
  return clsx(
    noticePrefixCls,
    className,
    attrs.class as any,
    classNames?.root,
    rawProps.closable && `${noticePrefixCls}-closable`,
    stackInThreshold && `${noticePrefixCls}-stack-in-threshold`,
  )
}

function getStyle() {
  const offset = mergedOffset.value
  const style: Record<string, any> = {
    '--notification-index': mergedIndex.value ?? 0,
    ...rawProps.styles?.root,
    ...rawProps.style,
  }
  if (offset !== undefined)
    style['--notification-y'] = `${offset}px`
  return style as CSSProperties
}
</script>

<template>
  <div
    v-bind="getRootProps()"
    ref="nodeRef"
    :role="getProps().role ?? getRootProps()?.role ?? 'alert'"
    :data-notification-index="mergedIndex ?? 0"
    :class="getClass()"
    :style="getStyle()"
    @click="onInternalClick"
    @mouseenter="onInternalMouseEnter"
    @mouseleave="onInternalMouseLeave"
  >
    <div v-if="isNonNullable(getProps().icon)" :class="getPartClass('wrapper')" :style="getProps().styles?.wrapper">
      <div :class="getPartClass('icon')" :style="getProps().styles?.icon">
        <component :is="renderNode(getProps().icon)" />
      </div>
      <div v-if="hasSection()" :class="getPartClass('section')" :style="getProps().styles?.section">
        <div :class="getPartClass('title')" :style="getProps().styles?.title">
          <component :is="renderNode(getProps().title)" />
        </div>
        <div :class="getPartClass('description')" :style="getProps().styles?.description">
          <component :is="renderNode(getProps().description)" />
        </div>
      </div>
      <div v-else-if="isNonNullable(getProps().title)" :class="getPartClass('title')" :style="getProps().styles?.title">
        <component :is="renderNode(getProps().title)" />
      </div>
      <div v-else-if="isNonNullable(getProps().description)" :class="getPartClass('description')" :style="getProps().styles?.description">
        <component :is="renderNode(getProps().description)" />
      </div>
    </div>
    <div v-else-if="hasSection()" :class="getPartClass('section')" :style="getProps().styles?.section">
      <div :class="getPartClass('title')" :style="getProps().styles?.title">
        <component :is="renderNode(getProps().title)" />
      </div>
      <div :class="getPartClass('description')" :style="getProps().styles?.description">
        <component :is="renderNode(getProps().description)" />
      </div>
    </div>
    <div v-else-if="isNonNullable(getProps().title)" :class="getPartClass('title')" :style="getProps().styles?.title">
      <component :is="renderNode(getProps().title)" />
    </div>
    <div v-else-if="isNonNullable(getProps().description)" :class="getPartClass('description')" :style="getProps().styles?.description">
      <component :is="renderNode(getProps().description)" />
    </div>

    <div v-if="isVueRenderable(getProps().actions)" :class="getPartClass('actions')" :style="getProps().styles?.actions">
      <component :is="renderNode(getProps().actions)" />
    </div>

    <button
      v-if="getProps().closable"
      type="button"
      :class="getPartClass('close')"
      aria-label="Close"
      v-bind="closeBtnAriaProps"
      :style="getProps().styles?.close"
      @click="onInternalCloseClick"
    >
      <component :is="renderNode(closableConfig.closeIcon)" />
    </button>

    <component :is="getProps().components?.progress || DefaultProgress" v-if="hasProgress()" v-bind="getProgressProps()" />
  </div>
</template>
