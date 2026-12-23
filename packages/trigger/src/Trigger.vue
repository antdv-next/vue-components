<script setup lang="ts">
import type { PortalProps } from '@v-c/portal'
import type { Slots } from 'vue'
import type { TriggerContextProps, UniqueShowOptions } from './context'
import type { AlignType, ArrowTypeOuter, TriggerProps, TriggerSlots } from './interface'
import type { OpenEffects, PopupState } from './popupState'
import Portal from '@v-c/portal'
import { useResizeObserver } from '@v-c/resize-observer'
import { classNames } from '@v-c/util'
import { getShadowRoot } from '@v-c/util/dist/Dom/shadow'
import useSlotSource from '@v-c/util/dist/hooks/useSlotSource'
import SlotTarget from '@v-c/util/dist/SlotTarget'
import { createElementRef, resolveToElement } from '@v-c/util/dist/vnode'
import { computed, effectScope, nextTick, onBeforeUnmount, shallowRef, toRef, useAttrs, useId, watch } from 'vue'
import { useTriggerContext, useUniqueContext } from './context'
import useAction from './hooks/useAction'
import useAlign from './hooks/useAlign'
import useDelay from './hooks/useDelay'
import useRenderRoot from './hooks/useRenderRoot'
import useTargetMove from './hooks/useTargetMove'
import useWatch from './hooks/useWatch'
import useWinClick from './hooks/useWinClick'
import { getPortal } from './portal'
import TriggerPopup from './TriggerPopup.vue'
import { getAlignPopupClassName } from './util'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TriggerProps>(), {
  prefixCls: 'vc-trigger-popup',
  action: 'hover',
  disabled: false,
  mouseLeaveDelay: 0.1,
  maskClosable: true,
  builtinPlacements: () => ({}),
  popupVisible: undefined,
  defaultPopupVisible: undefined,
  getPopupContainer: undefined,
  forceRender: undefined,
  autoDestroy: undefined,
  mask: undefined,
  popup: undefined,
  alignPoint: undefined,
  fresh: undefined,
  unique: undefined,
  arrow: undefined,
})
const slots = defineSlots<TriggerSlots>()

const attrs: Record<string, any> = useAttrs()

const EMPTY_ALIGN: AlignType = {}

// =========================== Mobile ===========================
const isMobile = toRef(() => !!props.mobile)

// ========================== Context ===========================
const subPopupElements = new Map<string, HTMLElement>()
const parentContext = useTriggerContext()

// Leave listeners attached to each registered sub-popup element. This is
// the symmetric counterpart of the `inPopupOrChild` "enter" protection:
// once the cursor is inside a nested popup (a separate portal), the parent
// popup's own `mouseleave` can no longer fire, so without this binding the
// parent would never learn that the cursor left the nested popup and would
// stay open forever (e.g. Dropdown + SubMenu hover). See antdv-next#793.
const subPopupLeaveHandlers = new Map<HTMLElement, (event: MouseEvent) => void>()

function bindSubPopupLeave(ele: HTMLElement) {
  if (subPopupLeaveHandlers.has(ele)) {
    return
  }
  const handler = (event: MouseEvent) => {
    onPopupMouseLeave(event)
  }
  subPopupLeaveHandlers.set(ele, handler)
  ele.addEventListener('mouseleave', handler)
}

function unbindSubPopupLeave(ele: HTMLElement) {
  const handler = subPopupLeaveHandlers.get(ele)
  if (handler) {
    ele.removeEventListener('mouseleave', handler)
    subPopupLeaveHandlers.delete(ele)
  }
}

const context = shallowRef<TriggerContextProps>({
  registerSubPopup(id, subPopupEle) {
    const prevEle = subPopupElements.get(id)
    if (prevEle && prevEle !== subPopupEle) {
      unbindSubPopupLeave(prevEle)
    }
    if (subPopupEle) {
      subPopupElements.set(id, subPopupEle)
      bindSubPopupLeave(subPopupEle)
    }
    else {
      subPopupElements.delete(id)
    }
    parentContext?.value.registerSubPopup(id, subPopupEle)
  },
})

// Make sure no leave listeners leak when the trigger itself is torn down
// while a nested popup is still mounted.
onBeforeUnmount(() => {
  subPopupLeaveHandlers.forEach((handler, ele) => {
    ele.removeEventListener('mouseleave', handler)
  })
  subPopupLeaveHandlers.clear()
})

// ======================== UniqueContext =========================
const uniqueContext = useUniqueContext()

// =========================== Popup ============================
const id = useId()
const popupEle = shallowRef<HTMLDivElement | null>(null)
// Used for forwardRef popup. Not use internal
const externalPopupRef = shallowRef<HTMLDivElement | null>(null)
const setPopupRef = createElementRef<HTMLDivElement>((element) => {
  externalPopupRef.value = element
  popupEle.value = element
  parentContext?.value?.registerSubPopup(id, element ?? null)
})

// =========================== Target ===========================
// Use state to control here since `useRef` update not trigger render
const targetEle = shallowRef<HTMLElement>()
// Used for forwardRef target. Not use internal
const externalForwardRef = shallowRef<HTMLElement | null>(null)
let targetRoot: any
// Vue calls function refs while the render effect is active: reading `targetEle` here
// would subscribe the render to it, and every trigger would render twice on mount.
const setTargetRef = createElementRef((element) => {
  targetEle.value = element ?? undefined
  externalForwardRef.value = element ?? null
}, node => resolveToElement(node) ?? resolveToElement(targetRoot))

/** In Vapor `root` is the root element of a component, which may expose another one. */
function onTargetRoot(root: any, _key?: PropertyKey, exposed?: any) {
  targetRoot = root
  setTargetRef(exposed ?? root)
}

function inPopupOrChild(ele: EventTarget) {
  const childDOM = targetEle.value
  return !!(
    childDOM?.contains(ele as HTMLElement)
    || (childDOM && getShadowRoot(childDOM)?.host === ele)
    || ele === childDOM
    || popupEle.value?.contains(ele as HTMLElement)
    || (popupEle.value && getShadowRoot(popupEle.value)?.host === ele)
    || ele === popupEle.value
    || [...subPopupElements.values()]
      .some(
        subPopupEle => subPopupEle.contains(ele as HTMLElement) || ele === subPopupEle,
      )
  )
}

// =========================== Arrow ============================
const innerArrow = computed<ArrowTypeOuter | null>(() => {
  return props.arrow
    ? {
        ...props.arrow !== true ? props.arrow : {},
      }
    : null
})

// ============================ Open ============================
const internalOpen = shallowRef(props.popupVisible ?? props.defaultPopupVisible ?? false)

// Render still use props as first priority
// `rawOpen` is the open state the trigger actually tracks; `disabled` only
// suppresses the popup's visibility, so state transitions must keep flowing
// through while it is set (see `internalTriggerOpen`).
const rawOpen = toRef(() => props.popupVisible ?? internalOpen.value)

const mergedOpen = computed(() => rawOpen.value && !props.disabled)

const isOpen = () => mergedOpen.value

watch(
  () => props.popupVisible,
  async (nextVisible) => {
    if (nextVisible !== undefined) {
      await nextTick()
      internalOpen.value = nextVisible
    }
  },
)

// Extract common options for UniqueProvider
function getUniqueOptions(delay: number = 0) {
  return {
    popup: slots.popup ?? props.popup,
    target: targetEle.value,
    delay,
    prefixCls: props.prefixCls,
    popupClassName: props.popupClassName,
    uniqueContainerClassName: props.uniqueContainerClassName,
    uniqueContainerStyle: props.uniqueContainerStyle,
    popupStyle: props.popupStyle,
    popupPlacement: props.popupPlacement,
    builtinPlacements: props.builtinPlacements,
    popupAlign: props.popupAlign,
    zIndex: props.zIndex,
    mask: props.mask,
    maskClosable: props.maskClosable,
    popupMotion: props.popupMotion,
    maskMotion: props.maskMotion,
    arrow: innerArrow.value,
    getPopupContainer: props.getPopupContainer,
    getPopupClassNameFromAlign: props.getPopupClassNameFromAlign,
    id,
    onEsc,
  } as UniqueShowOptions
}

// Handle controlled state changes for UniqueProvider
// Only sync to UniqueProvider when it's controlled mode
// If there is a parentContext, don't call uniqueContext methods
if (uniqueContext && !parentContext) {
  watch([mergedOpen, targetEle], () => {
    if (props.unique && targetEle.value && props.popupVisible !== undefined) {
      if (mergedOpen.value) {
        uniqueContext.show(getUniqueOptions(props.mouseEnterDelay ?? 0), isOpen)
      }
      else {
        uniqueContext.hide(props.mouseLeaveDelay || 0, id)
      }
    }
  })
}

// `show` hands over a snapshot of the options. Keep the shared popup in sync
// when they change while it is open; the provider ignores other triggers.
if (uniqueContext?.update && !parentContext) {
  watch(
    [() => props.unique && targetEle.value ? getUniqueOptions() : null, useSlotSource(slots as Slots, 'popup')],
    ([nextOptions]) => {
      if (nextOptions) {
        uniqueContext.update?.(nextOptions)
      }
    },
    { flush: 'post' },
  )
}

// The shared popup does not unmount together with this trigger.
onBeforeUnmount(() => {
  uniqueContext?.release?.(id)
})

function internalTriggerOpen(nextOpen: boolean) {
  // Compare against `rawOpen`, not `mergedOpen`: while `disabled` forces
  // `mergedOpen` to false, the underlying open state must still be able to
  // change so it is correct once `disabled` is lifted again.
  if (rawOpen.value !== nextOpen) {
    internalOpen.value = nextOpen
    props.onOpenChange?.(nextOpen)
    props.onPopupVisibleChange?.(nextOpen)
  }
}

// Trigger for delay
const delayInvoke = useDelay()

function triggerOpen(nextOpen: boolean, delay: number = 0) {
  // If UniqueContext exists and not controlled, pass delay to Provider instead of handling it internally
  // If there is a parentContext, don't call uniqueContext methods
  if (uniqueContext && props.unique && props.popupVisible === undefined && !parentContext) {
    if (nextOpen) {
      uniqueContext.show(getUniqueOptions(delay), isOpen)
    }
    else {
      uniqueContext.hide(delay, id)
    }
    return
  }

  // If it's controlled mode, always use internal trigger logic
  // UniqueProvider will be synced through the watcher above
  delayInvoke(() => {
    internalTriggerOpen(nextOpen)
  }, delay)
}

function onEsc({ top }: Parameters<NonNullable<PortalProps['onEsc']>>[0]) {
  if (top) {
    triggerOpen(false)
  }
}

// ========================== Motion ============================
const inMotion = shallowRef(false)
watch(mergedOpen, () => {
  if (mergedOpen.value) {
    inMotion.value = true
  }
})

const motionPrepareResolve = shallowRef<VoidFunction>()

// =========================== Align ============================
const mousePos = shallowRef<[x: number, y: number] | null>(null)
function setMousePosByEvent(event: any) {
  mousePos.value = [event.clientX, event.clientY]
}

const alignTarget = toRef(() =>
  props.alignPoint && mousePos.value !== null ? mousePos.value : targetEle.value,
)

// ================== Open-only effects (lazy) ==================
// Alignment, scroll / resize / target-move tracking, outside-click
// handling and the motion prepare hook only matter once the popup has
// rendered, yet they cost a dozen watchers per closed trigger. They are
// created in a child effect scope the first time the popup renders. The
// hooks observe `effectOpen`, a mirror of `mergedOpen` that only flips
// after the scope exists, so they still see the closed -> open edge.
const effectOpen = shallowRef(false)
const openEffects = shallowRef<OpenEffects | null>(null)
const openScope = effectScope()

const [showActions, hideActions] = useAction(
  toRef(() => props.action!),
  toRef(() => props.showAction),
  toRef(() => props.hideAction),
)
const clickToHide = toRef(() => hideActions.value.has('click') || hideActions.value.has('contextmenu'))

function triggerAlign() {
  openEffects.value?.onAlign(inMotion.value)
}
// An explicit request also refreshes the popup content
function forceAlign() {
  openEffects.value?.onAlign(inMotion.value, true)
}

function onScroll() {
  if (mergedOpen.value && props.alignPoint && clickToHide.value) {
    triggerOpen(false)
  }
}

function getAlignInfo() {
  return openEffects.value?.alignInfo.value ?? props.builtinPlacements?.[props.popupPlacement!] ?? EMPTY_ALIGN
}
const alignedClassName = computed(() => {
  const alignInfo = getAlignInfo()
  const baseClassName = getAlignPopupClassName(
    props.builtinPlacements!,
    props.prefixCls!,
    alignInfo,
    props.alignPoint!,
  )
  return classNames(baseClassName, props.getPopupClassNameFromAlign?.(alignInfo))
})

defineExpose({
  nativeElement: externalForwardRef,
  popupElement: externalPopupRef,
  forceAlign,
})

// ========================== Stretch ===========================
const targetWidth = shallowRef(0)
const targetHeight = shallowRef(0)

function syncTargetSize() {
  if (props.stretch && targetEle.value) {
    const rect = targetEle.value.getBoundingClientRect()
    targetWidth.value = rect.width
    targetHeight.value = rect.height
  }
}

function onTargetResize() {
  syncTargetSize()
  triggerAlign()
}

// ========================== Motion ============================
function onVisibleChanged(visible: boolean) {
  inMotion.value = false
  openEffects.value?.onAlign()
  props.afterOpenChange?.(visible)
  props.afterPopupVisibleChange?.(visible)
}

// We will trigger align when motion is in prepare
function onPrepare(element?: Element) {
  // https://github.com/antdv-next/antdv-next/issues/623
  // On the first open the motion runs as an *appear*, whose before-hook
  // fires during the popup's beforeMount — before the popup's function ref
  // (`setPopupRef`) has assigned `popupEle`. On vue 3.5.39 the post-flush
  // prepare align then runs while `popupEle` is still empty, so `_onAlign`
  // bails and the enter animation starts off-screen (first animation is
  // "lost" and the popup flashes). The transition hook hands us the popup
  // element, so seed `popupEle` from it to keep the prepare-time align
  // working. `setPopupRef` still runs post-mount for full registration.
  if (element && !popupEle.value) {
    popupEle.value = element as HTMLDivElement
  }
  syncTargetSize()
  return new Promise<void>((resolve) => {
    motionPrepareResolve.value = resolve
    inMotion.value = true
  })
}

// =========================== Action ===========================
/**
 * Util wrapper for trigger action
 * @param target
 * @param eventName  Listen event name
 * @param nextOpen  Next open state after trigger
 * @param getDelay Delay to trigger open change
 * @param callback Callback if current event need additional action
 * @param ignoreCheck  Ignore current event if check return true
 */
function wrapperAction(
  target: Record<string, any>,
  eventName: string,
  nextOpen: boolean,
  getDelay: () => number | undefined,
  callback?: (event: Event) => void,
  ignoreCheck?: () => boolean,
) {
  target[eventName] = (event: any) => {
    if (!ignoreCheck || !ignoreCheck()) {
      callback?.(event)
      triggerOpen(nextOpen, getDelay())
    }
  }
}

/** Used for prevent `hover` event conflict with mobile env */
let touched = false
const ignoreMouseTrigger = () => touched

/** Listeners on the trigger itself, which an outer trigger adds for example. The child gets them. */
const passedEventList = [
  'onContextmenu',
  'onClick',
  'onMousedown',
  'onTouchstart',
  'onMouseenter',
  'onMouseleave',
  'onFocus',
  'onBlur',
]

// Handlers read the open state and the delays when they run, so this only changes
// with the actions.
const childProps = computed(() => {
  const nextChildProps: Record<string, any> = {}
  const showAction = showActions.value
  const hideAction = hideActions.value

  // ======================= Action: Touch ========================
  const touchToShow = showAction.has('touch')
  const touchToHide = hideAction.has('touch')
  if (touchToShow || touchToHide) {
    nextChildProps.onTouchstart = () => {
      touched = true

      if (mergedOpen.value && touchToHide) {
        triggerOpen(false)
      }
      else if (!mergedOpen.value && touchToShow) {
        triggerOpen(true)
      }
    }
  }

  // ======================= Action: Click ========================
  const clickToShow = showAction.has('click')
  if (clickToShow || clickToHide.value) {
    nextChildProps.onClick = (event: MouseEvent) => {
      if (mergedOpen.value && clickToHide.value) {
        triggerOpen(false)
      }
      else if (!mergedOpen.value && clickToShow) {
        setMousePosByEvent(event)

        triggerOpen(true)
      }
      touched = false
    }
  }

  // ======================= Action: Hover ========================
  if (showAction.has('hover')) {
    // Compatible with old browser which not support pointer event
    for (const eventName of ['onMouseenter', 'onPointerenter']) {
      wrapperAction(
        nextChildProps,
        eventName,
        true,
        () => props.mouseEnterDelay,
        setMousePosByEvent,
        ignoreMouseTrigger,
      )
    }
  }

  if (hideAction.has('hover')) {
    for (const eventName of ['onMouseleave', 'onPointerleave']) {
      wrapperAction(
        nextChildProps,
        eventName,
        false,
        () => props.mouseLeaveDelay,
        undefined,
        ignoreMouseTrigger,
      )
    }
  }

  // ======================= Action: Focus ========================
  if (showAction.has('focus')) {
    wrapperAction(nextChildProps, 'onFocus', true, () => props.focusDelay)
  }

  if (hideAction.has('focus')) {
    wrapperAction(nextChildProps, 'onBlur', false, () => props.blurDelay)
  }

  // ==================== Action: ContextMenu =====================
  if (showAction.has('contextmenu')) {
    nextChildProps.onContextmenu = (event: MouseEvent) => {
      if (mergedOpen.value && hideAction.has('contextmenu')) {
        triggerOpen(false)
      }
      else {
        setMousePosByEvent(event)
        triggerOpen(true)
      }

      event.preventDefault()
    }
  }

  // Pass props into child for nest usage
  passedEventList.forEach((eventName) => {
    if (attrs[eventName]) {
      const own = nextChildProps[eventName]
      nextChildProps[eventName] = (...args: any[]) => {
        own?.(...args)
        // An array if there is one from several places
        ;[attrs[eventName]].flat(Infinity).forEach((handler: any) => handler?.(...args))
      }
    }
  })

  return nextChildProps
})

function onPopupMouseEnter(event: MouseEvent) {
  // Only trigger re-open when popup is visible
  if (
    showActions.value.has('hover')
    && (mergedOpen.value || inMotion.value)
    && popupEle.value?.contains(event.target as HTMLElement)
  ) {
    triggerOpen(true, props.mouseEnterDelay)
  }
}

function onPopupMouseLeave(event: MouseEvent) {
  const { relatedTarget } = event
  if (!hideActions.value.has('hover') || (relatedTarget && inPopupOrChild(relatedTarget))) {
    return
  }
  triggerOpen(false, props.mouseLeaveDelay)
}

// ============================ Perf ============================
function ensureOpenEffects() {
  if (openEffects.value) {
    return
  }
  openScope.run(() => {
    const [
      ready,
      offsetX,
      offsetY,
      offsetR,
      offsetB,
      arrowX,
      arrowY,
      scaleX,
      scaleY,
      alignInfo,
      onAlign,
      renewCount,
    ] = useAlign(
      effectOpen,
      popupEle as any,
      alignTarget as any,
      toRef(() => props.popupPlacement) as any,
      toRef(() => props.builtinPlacements) as any,
      toRef(() => props.popupAlign) as any,
      props.onPopupAlign,
      isMobile,
    )

    const syncTargetMove = useTargetMove(effectOpen, alignTarget as any, triggerAlign, isMobile)
    useWatch(effectOpen, targetEle as any, popupEle as any, triggerAlign, () => {
      syncTargetMove()
      onScroll()
    })
    watch(
      [mousePos, () => props.popupPlacement],
      async () => {
        await nextTick()
        triggerAlign()
      },
    )
    watch(
      () => JSON.stringify(props.popupAlign),
      async () => {
        await nextTick()
        const { builtinPlacements, popupPlacement } = props
        if (mergedOpen.value && !builtinPlacements?.[popupPlacement!]) {
          triggerAlign()
        }
      },
    )

    watch(
      [motionPrepareResolve],
      () => {
        if (motionPrepareResolve.value) {
          onAlign()
          motionPrepareResolve.value()
          motionPrepareResolve.value = undefined
        }
      },
      {
        flush: 'post',
      },
    )

    // Click to hide is special action since click popup element should not hide
    const onPopupPointerDown = useWinClick(
      effectOpen,
      toRef(() => clickToHide.value || hideActions.value.has('touch')),
      targetEle as any,
      popupEle as any,
      toRef(() => props.mask) as any,
      toRef(() => props.maskClosable) as any,
      inPopupOrChild,
      triggerOpen,
    )

    // =================== Resize Observer ===================
    // Use hook to observe target element resize
    // Pass targetEle directly instead of a function so the hook will re-observe when target changes
    useResizeObserver(effectOpen, targetEle, onTargetResize)

    openEffects.value = {
      ready,
      offsetX,
      offsetY,
      offsetR,
      offsetB,
      arrowX,
      arrowY,
      scaleX,
      scaleY,
      alignInfo,
      renewCount,
      onAlign,
      onPopupPointerDown,
    }
  })
}

// Create the effects before the popup first renders (open, forceRender
// or still in the leave motion), then let them observe the open state.
const rendedRef = shallowRef(false)
watch(
  [mergedOpen, () => props.forceRender || inMotion.value],
  ([open, keep]) => {
    if (open || keep) {
      rendedRef.value = true
      ensureOpenEffects()
    }
    effectOpen.value = open
  },
  { immediate: true, flush: 'sync' },
)

// =========================== Render ===========================
const showPopup = toRef(() =>
  rendedRef.value && !!targetEle.value && (!uniqueContext || !props.unique || !!parentContext),
)

const popupState: PopupState = {
  portal: getPortal() ?? Portal,
  context,
  triggerProps: props,
  effects: openEffects,
  targetEle,
  mergedOpen,
  inMotion,
  innerArrow,
  alignedClassName,
  targetWidth,
  targetHeight,
  getAlignInfo,
  setPopupRef,
  triggerAlign,
  onPopupMouseEnter,
  onPopupMouseLeave,
  onVisibleChanged,
  onPrepare,
  onEsc,
}

const renderRoot = useRenderRoot({
  props,
  slots,
  popupState,
  onRoot: onTargetRoot,
  getChildProps: () => childProps.value,
  shouldRenderPopup: () => showPopup.value,
})
</script>

<template>
  <component :is="renderRoot()" v-if="renderRoot" />
  <template v-else>
    <slot v-if="$slots.target" name="target" :open="mergedOpen" :bind="childProps" :set-ref="onTargetRoot" />
    <SlotTarget v-else :bind="childProps" :on-root="onTargetRoot">
      <slot :open="mergedOpen" />
    </SlotTarget>
    <TriggerPopup v-if="showPopup" :state="popupState" :popup="$slots.popup ?? popup" :is-slot="!!$slots.popup" />
  </template>
</template>
