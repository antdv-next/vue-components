<script setup lang="ts">
import type { TriggerContextProps, UniqueShowOptions } from '../context'
import type { UniqueProviderProps } from './interface'
import { classNames } from '@v-c/util'
import { createElementRef } from '@v-c/util/dist/vnode'
import { computed, shallowRef, watch } from 'vue'
import { useTriggerContext, useUniqueContextProvider } from '../context'
import useAlign from '../hooks/useAlign'
import useDelay from '../hooks/useDelay'
import { getAlignPopupClassName } from '../util'
import UniquePopup from './UniquePopup.vue'
import useTargetState from './useTargetState'

const props = defineProps<UniqueProviderProps>()

const [trigger, open, options, onTargetVisibleChanged, updateTarget] = useTargetState()
// ========================== Options ===========================
const mergedOptions = computed(() => {
  if (!options.value || !props.postTriggerProps) {
    return options.value
  }
  return props.postTriggerProps(options.value)
})

// =========================== Popup ============================
const popupEle = shallowRef<HTMLDivElement | null>(null)
const setPopupRef = createElementRef<HTMLDivElement>((element) => {
  if (element) {
    popupEle.value = element
  }
})

// ========================== Register ==========================
// Store the isOpen function from the latest show call
const isOpenRef = shallowRef<(() => boolean) | null>()
// Trigger of the latest show call
let ownerId: string | null = null
const delayInvoke = useDelay()
// Options of a `show` still waiting for its delay
let waitingOptions: UniqueShowOptions | null = null
function show(showOptions: UniqueShowOptions, isOpen: () => boolean) {
  // Store the isOpen function for later use in hide
  isOpenRef.value = isOpen
  ownerId = showOptions.id

  waitingOptions = showOptions
  delayInvoke(() => {
    const nextOptions = waitingOptions || showOptions
    waitingOptions = null
    trigger(nextOptions)
  }, showOptions.delay)
}

function update(nextOptions: UniqueShowOptions) {
  if (waitingOptions?.id === nextOptions.id) {
    waitingOptions = nextOptions
  }
  updateTarget(nextOptions)
}

function hide(delay: number, id?: string) {
  // A trigger which is closed already must not cancel the show of another one
  if (id !== undefined && id !== ownerId) {
    return
  }
  // Scheduling a hide cancels the waiting show
  waitingOptions = null
  delayInvoke(() => {
    // Check if we should still hide by calling the isOpen function
    // If isOpen returns true, it means another trigger wants to keep it open
    if (isOpenRef.value?.()) {
      return // Don't hide if something else wants it open
    }

    trigger(false)
    // Don't clear target, currentNode, options immediately, wait until animation completes
  }, delay)
}

function release(id: string) {
  if (ownerId !== id) {
    return
  }
  ownerId = null
  // The unmounted trigger may still report itself as open
  isOpenRef.value = null
  hide(0)
}

// =========================== Align ============================
const [
  ready,
  offsetX,
  offsetY,
  offsetR,
  offsetB,
  arrowX,
  arrowY,,, // scaleX - not used in UniqueProvider
  // scaleY - not used in UniqueProvider
  alignInfo,
  onAlign,
] = useAlign(
  open,
  popupEle as any,
  computed(() => mergedOptions.value?.target) as any,
  computed(() => mergedOptions.value?.popupPlacement) as any,
  computed(() => mergedOptions.value?.builtinPlacements || {}) as any,
  computed(() => mergedOptions.value?.popupAlign) as any,
)

// ========================== Motion ============================
// Track animation state to prevent ResizeObserver from triggering align during animation
const inMotion = shallowRef(false)

// Watch open state to set inMotion when opening
watch(open, () => {
  if (open.value) {
    inMotion.value = true
  }
})

// triggerAlign is used by ResizeObserver - respects inMotion state
function triggerAlign() {
  if (!inMotion.value) {
    onAlign()
  }
}

// Callback after animation completes
function onVisibleChanged(visible: boolean) {
  // Call useTargetState callback to handle animation state
  onTargetVisibleChanged(visible)
  // When animation completes, mark inMotion as false and trigger align
  inMotion.value = false
  onAlign()
}

const alignedClassName = computed(() => {
  if (!mergedOptions.value) {
    return ''
  }

  const baseClassName = getAlignPopupClassName(
    mergedOptions.value?.builtinPlacements || {},
    mergedOptions.value.prefixCls || '',
    alignInfo.value,
    false,
  )
  return classNames(
    baseClassName,
    mergedOptions.value?.getPopupClassNameFromAlign?.(alignInfo.value),
  )
})

useUniqueContextProvider({
  show,
  hide,
  update,
  release,
})

// =========================== Align ============================
// When target changes, align immediately - don't check inMotion
// This ensures popup moves to new position immediately when switching targets
watch(
  () => mergedOptions.value?.target,
  () => {
    onAlign()
  },
)

// =========================== Motion ===========================
function onPrepare(element?: Element) {
  // Same as Trigger's onPrepare: on the first open the appear hook fires
  // before `setPopupRef` can resolve Popup's exposed element, so seed
  // `popupEle` from the transition element to keep the prepare-time
  // align working (https://github.com/antdv-next/antdv-next/issues/623).
  if (element && !popupEle.value) {
    popupEle.value = element as HTMLDivElement
  }
  onAlign()
  return Promise.resolve()
}

// ======================== Trigger Context =====================
const parentContext = useTriggerContext()
const triggerContextValue = shallowRef<TriggerContextProps>({
  registerSubPopup: (id, subPopupEle) => {
    parentContext?.value?.registerSubPopup(id, subPopupEle)
  },
})

const popupState = {
  context: triggerContextValue,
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
}
</script>

<template>
  <slot />
  <UniquePopup :state="popupState" />
</template>
