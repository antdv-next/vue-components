<script setup lang="ts">
import type { TriggerRef } from '@v-c/trigger'
import type { CSSProperties } from 'vue'
import type { TourProps, TourSlots, TourStepInfo } from './interface'
import { Trigger } from '@v-c/trigger'
import { clsx } from '@v-c/util'
import omit from '@v-c/util/dist/omit'
import { computed, nextTick, onBeforeUnmount, shallowRef, toRef, unref, useAttrs, watch } from 'vue'
import { useClosable } from './hooks/useClosable'
import useTarget from './hooks/useTarget'
import Mask from './Mask.vue'
import Placeholder from './Placeholder.vue'
import { getPlacements } from './placements'
import TourStep from './TourStep/TourStep.vue'
import { getPlacement } from './util'

defineOptions({ name: 'VcTour', inheritAttrs: false })

const props = withDefaults(defineProps<TourProps>(), {
  open: undefined,
  defaultOpen: undefined,
  closeIcon: undefined,
  closable: undefined,
  mask: undefined,
  arrow: undefined,
  animated: undefined,
  scrollIntoViewOptions: undefined,
  zIndex: 1001,
  getPopupContainer: undefined,
  disabledInteraction: undefined,
  keyboard: undefined,
})
defineSlots<TourSlots>()

const CENTER_PLACEHOLDER: CSSProperties = {
  left: '50%',
  top: '50%',
  width: `1px`,
  height: `1px`,
}
const defaultScrollIntoViewOptions: ScrollIntoViewOptions = {
  block: 'center',
  inline: 'center',
}

const attrs = useAttrs()
const triggerRef = shallowRef<TriggerRef>()
const placeholderRef = shallowRef<HTMLDivElement | null>(null)
const inlineMode = computed(() => props.getPopupContainer === false)
const mergedPrefixCls = computed(() => props.prefixCls ?? 'vc-tour')
const mergedSteps = computed(() => props.steps ?? [])
const stepCount = computed(() => mergedSteps.value.length)

const mergedCurrent = shallowRef<number>(
  typeof props.current === 'number'
    ? props.current
    : props.defaultCurrent ?? 0,
)
function setMergedCurrent(nextCurrent: number) {
  if (typeof props.current === 'undefined') {
    mergedCurrent.value = nextCurrent
  }
}
watch(
  () => props.current,
  (val) => {
    if (typeof val === 'number') {
      mergedCurrent.value = val
    }
  },
)
const internalOpen = shallowRef<boolean | undefined>(
  typeof props.open === 'boolean' ? props.open : props.defaultOpen,
)
function setInternalOpen(nextOpen?: boolean) {
  if (typeof props.open === 'undefined') {
    internalOpen.value = nextOpen
  }
}
watch(
  () => props.open,
  (val) => {
    if (typeof val !== 'undefined') {
      internalOpen.value = val
    }
  },
)

const mergedOpen = computed(() => {
  if (mergedCurrent.value < 0 || mergedCurrent.value >= stepCount.value) {
    return false
  }
  return internalOpen.value ?? true
})

// Record if already rended in the DOM to avoid `findDOMNode` issue
const hasOpened = shallowRef(mergedOpen.value)
const openRef = shallowRef(mergedOpen.value)

watch(
  [mergedOpen],
  async () => {
    await nextTick()
    if (mergedOpen.value) {
      if (!openRef.value) {
        setMergedCurrent(0)
      }
      hasOpened.value = true
    }
    openRef.value = mergedOpen.value
  },
)

const stepInfo = computed(() => (mergedSteps.value?.[mergedCurrent.value] ?? {}) as TourStepInfo)
const mergedClosable = useClosable(
  toRef(() => stepInfo.value.closable),
  toRef(() => stepInfo.value.closeIcon),
  toRef(() => props.closable),
  toRef(() => props.closeIcon),
)

const mergedMask = computed(() => {
  const mask = stepInfo.value?.mask ?? props.mask ?? true
  return mergedOpen.value && mask
})

const mergedScrollIntoViewOptions = computed(() => stepInfo?.value?.scrollIntoViewOptions ?? props.scrollIntoViewOptions ?? defaultScrollIntoViewOptions)

// ====================== Align Target ======================
const [posInfo, targetElement] = useTarget(
  computed(() => unref(stepInfo?.value?.target)),
  mergedOpen,
  computed(() => props.gap),
  mergedScrollIntoViewOptions,
  inlineMode,
  placeholderRef,
)
const mergedPlacement = computed(() => getPlacement(
  targetElement.value as any,
  props.placement as any,
  stepInfo.value?.placement as any,
))

// ========================= arrow =========================
const mergedArrow = computed(
  () => {
    if (!targetElement.value) {
      return false
    }
    if (typeof stepInfo.value?.arrow !== 'undefined') {
      return stepInfo.value?.arrow
    }
    return typeof props.arrow === 'undefined' ? true : props.arrow
  },
)

const arrowPointAtCenter = computed(() => typeof mergedArrow.value === 'object' ? mergedArrow?.value?.pointAtCenter : false)
watch(
  [arrowPointAtCenter, mergedCurrent],
  async () => {
    await nextTick()
    triggerRef?.value?.forceAlign?.()
  },
  {
    immediate: true,
  },
)
// ========================= Change =========================
function onInternalChange(nextCurrent: number) {
  setMergedCurrent(nextCurrent)
  props.onChange?.(nextCurrent)
}

// The popup renders several times while it is aligned. The step and its panel stay out of that as
// long as their props are the same, so these are not inline, and there is a step of its own for the
// `panel` slot: Vue always renders a component again that has a conditional slot.
const handlePrev = () => onInternalChange(mergedCurrent.value - 1)
const handleNext = () => onInternalChange(mergedCurrent.value + 1)

const mergedBuiltinPlacements = computed(() => {
  const { builtinPlacements } = props
  if (builtinPlacements) {
    return typeof builtinPlacements === 'function' ? builtinPlacements({ arrowPointAtCenter: arrowPointAtCenter.value }) : builtinPlacements
  }
  return getPlacements(arrowPointAtCenter.value)
})
function handleClose() {
  setInternalOpen(false)
  props.onClose?.(mergedCurrent.value)
}

// ====================== Keyboard ======================
const mergedKeyboard = computed(() => props.keyboard ?? true)

function handleEscClose({ event }: { top: boolean, event: KeyboardEvent }) {
  if (mergedKeyboard.value && mergedClosable.value !== null) {
    event.preventDefault()
    handleClose()
  }
}

function isEditableTarget(e: KeyboardEvent) {
  const target = e.target as HTMLElement
  if (!target)
    return false
  const tagName = target.tagName.toLowerCase()
  return tagName === 'input' || tagName === 'textarea' || target.isContentEditable
}

function keyboardHandler(e: KeyboardEvent) {
  if (isEditableTarget(e))
    return

  if (mergedKeyboard.value && e.key === 'ArrowLeft' && mergedCurrent.value > 0) {
    e.preventDefault()
    onInternalChange(mergedCurrent.value - 1)
  }

  if (mergedKeyboard.value && e.key === 'ArrowRight' && mergedCurrent.value < mergedSteps.value.length - 1) {
    e.preventDefault()
    onInternalChange(mergedCurrent.value + 1)
  }
}

watch(
  mergedOpen,
  (open, _, onCleanup) => {
    // Guard against SSR — the immediate run fires during component setup
    // on the server where `window` is undefined.
    if (typeof window === 'undefined') {
      return
    }
    if (open) {
      window.addEventListener('keydown', keyboardHandler)
      onCleanup(() => {
        window.removeEventListener('keydown', keyboardHandler)
      })
    }
    else {
      window.removeEventListener('keydown', keyboardHandler)
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (typeof window === 'undefined') {
    return
  }
  window.removeEventListener('keydown', keyboardHandler)
})

// when targetElement is not exist, use body as triggerDOMNode
function fallbackDOM() {
  return targetElement.value || (typeof document !== 'undefined' ? document.body : null)
}

function handleFinish() {
  handleClose()
  props.onFinish?.()
}

// ====================== Placeholder =======================
const placeholderClassName = computed(() => clsx(
  props.className,
  attrs.class as any,
  props.rootClassName,
  `${mergedPrefixCls.value}-target-placeholder`,
))

const placeholderStyle = computed(() => {
  const pos = posInfo.value
  const basePosition: CSSProperties = pos
    ? {
        left: `${pos.left}px`,
        top: `${pos.top}px`,
        width: `${pos.width}px`,
        height: `${pos.height}px`,
      }
    : CENTER_PLACEHOLDER
  const style: CSSProperties = {
    ...basePosition,
    position: inlineMode.value ? 'absolute' : 'fixed',
    pointerEvents: 'none',
    ...props.style,
  }
  if (attrs.style && typeof attrs.style === 'object')
    Object.assign(style, attrs.style)
  return style
})

/** In an object, or the template would pass the element in place of the ref. */
const placeholderProps = { domRef: placeholderRef, fallbackDOM }

// ========================== Mask ==========================
const maskConfig = computed(() => typeof mergedMask.value === 'object' ? mergedMask.value : undefined)
</script>

<template>
  <template v-if="targetElement !== undefined && hasOpened">
    <Mask
      :get-popup-container="getPopupContainer"
      :styles="styles"
      :class-names="classNames"
      :z-index="zIndex"
      :prefix-cls="mergedPrefixCls"
      :pos="(posInfo as any)"
      :show-mask="!!mergedMask"
      :style="maskConfig?.style"
      :fill="maskConfig?.color"
      :open="mergedOpen"
      :animated="animated"
      :root-class-name="rootClassName"
      :disabled-interaction="disabledInteraction"
      :on-esc="handleEscClose"
    />
    <Trigger
      v-bind="omit($attrs, ['class', 'style'])"
      ref="triggerRef"
      :get-popup-container="(getPopupContainer as any)"
      :builtin-placements="mergedBuiltinPlacements"
      :popup-style="stepInfo.style"
      :popup-placement="mergedPlacement"
      :popup-visible="mergedOpen"
      :popup-class-name="clsx(rootClassName, stepInfo.className)"
      :prefix-cls="mergedPrefixCls"
      :force-render="false"
      auto-destroy
      :z-index="zIndex"
      :arrow="!!mergedArrow"
      :on-popup-align="onPopupAlign"
    >
      <template #target="{ bind, setRef }">
        <Placeholder
          :ref="setRef"
          :open="mergedOpen"
          :auto-lock="!inlineMode"
          :get-container="(getPopupContainer as any)"
          :class="placeholderClassName"
          :style="placeholderStyle"
          v-bind="{ ...placeholderProps, ...bind }"
        />
      </template>
      <template #popup>
        <TourStep
          v-if="$slots.panel"
          :styles="styles"
          :class-names="classNames"
          :arrow="mergedArrow"
          :prefix-cls="mergedPrefixCls"
          :total="stepCount"
          :render-panel="renderPanel"
          :on-prev="handlePrev"
          :on-next="handleNext"
          :on-close="handleClose"
          :current="mergedCurrent"
          :on-finish="handleFinish"
          v-bind="stepInfo"
          :closable="mergedClosable"
        >
          <template #default="panel">
            <slot name="panel" v-bind="panel" />
          </template>
        </TourStep>
        <TourStep
          v-else
          :styles="styles"
          :class-names="classNames"
          :arrow="mergedArrow"
          :prefix-cls="mergedPrefixCls"
          :total="stepCount"
          :render-panel="renderPanel"
          :on-prev="handlePrev"
          :on-next="handleNext"
          :on-close="handleClose"
          :current="mergedCurrent"
          :on-finish="handleFinish"
          v-bind="stepInfo"
          :closable="mergedClosable"
        />
      </template>
    </Trigger>
  </template>
</template>
