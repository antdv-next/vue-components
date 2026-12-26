import type { PortalProps } from '@v-c/portal'
import type { VueNode } from '@v-c/util/dist/type'
import type { CSSMotionProps } from '@v-c/util/dist/utils/transition'
import type { CSSProperties, Ref } from 'vue'
import type { TriggerContextProps } from './context.ts'
import type { ActionType, AlignType, AnimationType, ArrowPos, ArrowTypeOuter, BuildInPlacements } from './interface'
import type { MobileConfig } from './Popup'
import Portal from '@v-c/portal'
import { useResizeObserver } from '@v-c/resize-observer'
import { classNames } from '@v-c/util'
import { isDOM } from '@v-c/util/dist/Dom/findDOMNode'
import isVisible from '@v-c/util/dist/Dom/isVisible'
import { getShadowRoot } from '@v-c/util/dist/Dom/shadow'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { createElementRef } from '@v-c/util/dist/vnode'
import { computed, createVNode, defineComponent, effectScope, nextTick, onBeforeUnmount, reactive, ref, shallowRef, toRaw, toRef, useId, watch, watchEffect } from 'vue'
import { TriggerContextProvider, useTriggerContext, useUniqueContext } from './context.ts'
import useAction from './hooks/useAction.ts'
import useAlign from './hooks/useAlign.ts'
import useDelay from './hooks/useDelay.ts'
import useTargetMove from './hooks/useTargetMove.ts'
import useWatch from './hooks/useWatch.ts'
import useWinClick from './hooks/useWinClick.ts'
import Popup from './Popup'
import { getAlignPopupClassName } from './util.ts'

export type {
  ActionType,
  AlignType,
  AnimationType,
  ArrowTypeOuter as ArrowType,
  BuildInPlacements,
}

export interface TriggerRef {
  nativeElement: HTMLElement
  popupElement: HTMLDivElement
  forceAlign: VoidFunction
}

// Removed Props List
// Seems this can be auto
// getDocument?: (element?: HTMLElement) => Document;

// New version will not wrap popup with `rc-trigger-popup-content` when multiple children

export interface TriggerProps {
  action?: ActionType | ActionType[]
  showAction?: ActionType[]
  hideAction?: ActionType[]
  /** Temporarily suppress popup visibility without resetting the current open state. */
  disabled?: boolean

  prefixCls?: string

  zIndex?: number

  onPopupAlign?: (element: HTMLElement, align: AlignType) => void

  stretch?: string

  // ==================== Open =====================
  popupVisible?: boolean
  defaultPopupVisible?: boolean
  onOpenChange?: (visible: boolean) => void
  afterOpenChange?: (visible: boolean) => void
  /** @deprecated Use `onOpenChange` instead */
  onPopupVisibleChange?: (visible: boolean) => void
  /** @deprecated Use `afterOpenChange` instead */
  afterPopupVisibleChange?: (visible: boolean) => void

  // =================== Portal ====================
  getPopupContainer?: ((node: HTMLElement) => HTMLElement) | false
  forceRender?: boolean
  autoDestroy?: boolean

  // ==================== Mask =====================
  mask?: boolean
  maskClosable?: boolean

  // =================== Motion ====================
  /** Set popup motion. You can ref `rc-motion` for more info. */
  popupMotion?: CSSMotionProps
  /** Set mask motion. You can ref `rc-motion` for more info. */
  maskMotion?: CSSMotionProps

  // ==================== Delay ====================
  mouseEnterDelay?: number
  mouseLeaveDelay?: number

  focusDelay?: number
  blurDelay?: number

  // ==================== Popup ====================
  popup: VueNode | (() => VueNode)
  popupPlacement?: string
  builtinPlacements?: BuildInPlacements
  popupAlign?: AlignType
  popupClassName?: string
  /** Pass to `UniqueProvider` UniqueContainer */
  uniqueContainerClassName?: string
  /** Pass to `UniqueProvider` UniqueContainer */
  uniqueContainerStyle?: CSSProperties
  popupStyle?: CSSProperties
  getPopupClassNameFromAlign?: (align: AlignType) => string
  onPopupClick?: (e: MouseEvent) => void

  alignPoint?: boolean // Maybe we can support user pass position in the future

  /**
   * Trigger will memo content when close.
   * This may affect the case if want to keep content update.
   * Set `fresh` to `false` will always keep update.
   */
  fresh?: boolean

  /**
   * Config with UniqueProvider to shared the floating popup.
   */
  unique?: boolean

  // ==================== Arrow ====================
  arrow?: boolean | ArrowTypeOuter

  // // ========================== Mobile ==========================
  /**
   * @private
   * Will replace the config of root props.
   * This will directly trade as mobile view which will not check what real is.
   * This is internal usage currently, do not use in your prod.
   */
  mobile?: MobileConfig
}

const defaults = {
  prefixCls: 'vc-trigger-popup',
  action: 'hover',
  disabled: false,
  mouseLeaveDelay: 0.1,
  maskClosable: true,
  builtinPlacements: {},
  popupVisible: undefined,
  defaultPopupVisible: undefined,
} as any
const EMPTY_ALIGN: AlignType = {}

interface OpenEffects {
  ready: Ref<boolean>
  offsetX: Ref<number>
  offsetY: Ref<number>
  offsetR: Ref<number>
  offsetB: Ref<number>
  arrowX: Ref<number>
  arrowY: Ref<number>
  scaleX: Ref<number>
  scaleY: Ref<number>
  alignInfo: Ref<AlignType>
  onAlign: (motionPrepare?: boolean, renew?: boolean) => void
  onPopupPointerDown: () => void
}

export function generateTrigger(PortalComponent: any = Portal) {
  return defineComponent<TriggerProps>(
    (props = defaults, { expose, slots, attrs }) => {
      const mergedAutoDestroy = toRef(() => props.autoDestroy ?? false)
      const openUncontrolled = toRef(() => props.popupVisible === undefined)
      // =========================== Mobile ===========================
      const isMobile = toRef(() => !!props.mobile)
      // ========================== Context ===========================
      const subPopupElements = ref<Record<string, HTMLElement | null>>({})
      const parentContext = useTriggerContext()

      // `onPopupMouseLeave` is assigned by the hover action watchEffect below.
      // It is declared here so the sub-popup leave binding can reference it
      // safely (sub-popups register during mount, i.e. after setup completes).
      let onPopupMouseLeave: undefined | ((event: MouseEvent) => void)

      // Leave listeners attached to each registered sub-popup element. This is
      // the symmetric counterpart of the `inPopupOrChild` "enter" protection:
      // once the cursor is inside a nested popup (a separate portal), the parent
      // popup's own `mouseleave` can no longer fire, so without this binding the
      // parent would never learn that the cursor left the nested popup and would
      // stay open forever (e.g. Dropdown + SubMenu hover). See antdv-next#793.
      const subPopupLeaveHandlers = new Map<HTMLElement, (event: MouseEvent) => void>()

      const bindSubPopupLeave = (ele: HTMLElement) => {
        if (subPopupLeaveHandlers.has(ele)) {
          return
        }
        const handler = (event: MouseEvent) => {
          onPopupMouseLeave?.(event)
        }
        subPopupLeaveHandlers.set(ele, handler)
        ele.addEventListener('mouseleave', handler)
      }

      const unbindSubPopupLeave = (ele: HTMLElement) => {
        const handler = subPopupLeaveHandlers.get(ele)
        if (handler) {
          ele.removeEventListener('mouseleave', handler)
          subPopupLeaveHandlers.delete(ele)
        }
      }

      const context = computed<TriggerContextProps>(() => {
        return {
          registerSubPopup(id, subPopupEle) {
            const prevEle = subPopupElements.value[id] ?? null
            if (subPopupEle) {
              subPopupElements.value[id] = subPopupEle
              if (prevEle && prevEle !== subPopupEle) {
                unbindSubPopupLeave(prevEle)
              }
              bindSubPopupLeave(subPopupEle)
            }
            else {
              if (prevEle) {
                unbindSubPopupLeave(prevEle)
              }
              delete subPopupElements.value[id]
            }
            parentContext?.value.registerSubPopup(id, subPopupEle)
          },
        }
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
      // Vue calls function refs while the render effect is active: reading `targetEle` here
      // would subscribe the render to it, and every trigger would render twice on mount.
      const setTargetRef = createElementRef((element) => {
        targetEle.value = element ?? undefined
        externalForwardRef.value = element ?? null
      })

      const originChildProps = reactive<Record<string, any>>({})
      const baseActionProps = shallowRef<Record<string, any>>({})
      const hoverActionProps = shallowRef<Record<string, any>>({})
      const cloneProps = computed<Record<string, any>>(() => ({
        ...baseActionProps.value,
        ...hoverActionProps.value,
      }))

      const inPopupOrChild = (ele: EventTarget) => {
        const childDOM = targetEle.value
        return (
          childDOM?.contains(ele as HTMLElement)
          || (childDOM && getShadowRoot(childDOM)?.host === ele)
          || ele === childDOM
          || popupEle.value?.contains(ele as HTMLElement)
          || (popupEle.value && getShadowRoot(popupEle.value)?.host === ele)
          || ele === popupEle.value
          || Object.values(subPopupElements.value)
            .some(
              subPopupEle => subPopupEle?.contains(ele as HTMLElement) || ele === subPopupEle,
            )
        )
      }

      // =========================== Arrow ============================
      const innerArrow = computed<ArrowTypeOuter | null>(() => {
        return props.arrow
          ? {
              ...props?.arrow !== true ? props?.arrow : {},
            }
          : null
      })

      // ============================ Open ============================
      const internalOpen = shallowRef(props?.defaultPopupVisible ?? false)

      if (props.popupVisible !== undefined) {
        internalOpen.value = props.popupVisible
      }

      // Render still use props as first priority
      // `rawOpen` is the open state the trigger actually tracks; `disabled` only
      // suppresses the popup's visibility, so state transitions must keep flowing
      // through while it is set (see `internalTriggerOpen`).
      const rawOpen = computed(() => {
        return props?.popupVisible ?? internalOpen.value
      })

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
      const getUniqueOptions = (delay: number = 0) => {
        return {
          popup: props.popup,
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
        }
      }

      // Handle controlled state changes for UniqueProvider
      // Only sync to UniqueProvider when it's controlled mode
      // If there is a parentContext, don't call uniqueContext methods

      watch([mergedOpen, targetEle], () => {
        if (uniqueContext && props.unique && targetEle.value && !openUncontrolled.value && !parentContext?.value) {
          if (mergedOpen.value) {
            const enterDelay = props.mouseEnterDelay ?? 0
            uniqueContext?.show(getUniqueOptions(enterDelay) as any, isOpen)
          }
          else {
            uniqueContext?.hide(props.mouseLeaveDelay || 0, id)
          }
        }
      })

      // `show` hands over a snapshot of the options. Keep the shared popup in sync
      // when they change while it is open; the provider ignores other triggers.
      if (uniqueContext?.update) {
        watch(
          () => props.unique && targetEle.value && !parentContext?.value ? getUniqueOptions() : null,
          (nextOptions) => {
            if (nextOptions) {
              uniqueContext.update?.(nextOptions as any)
            }
          },
          { flush: 'post' },
        )
      }

      // The shared popup does not unmount together with this trigger.
      onBeforeUnmount(() => {
        uniqueContext?.release?.(id)
      })

      // Handlers read the open state straight from `mergedOpen`; no mirror ref.
      const openRef = mergedOpen

      const internalTriggerOpen = (nextOpen: boolean) => {
        // Compare against `rawOpen`, not `mergedOpen`: while `disabled` forces
        // `mergedOpen` to false, the underlying open state must still be able to
        // change so it is correct once `disabled` is lifted again.
        if (rawOpen.value !== nextOpen) {
          internalOpen.value = nextOpen
          props?.onOpenChange?.(nextOpen)
          props?.onPopupVisibleChange?.(nextOpen)
        }
      }

      // Trigger for delay
      const delayInvoke = useDelay()

      const triggerOpen = (nextOpen: boolean, delay: number = 0) => {
        // If it's controlled mode, always use internal trigger logic
        // UniqueProvider will be synced through useLayoutEffect
        if (props.popupVisible !== undefined) {
          delayInvoke(() => {
            internalTriggerOpen(nextOpen)
          }, delay)
          return
        }

        // If UniqueContext exists and not controlled, pass delay to Provider instead of handling it internally
        // If there is a parentContext, don't call uniqueContext methods
        if (uniqueContext && props.unique && openUncontrolled.value && !parentContext?.value) {
          if (nextOpen) {
            uniqueContext?.show(getUniqueOptions(delay) as any, isOpen)
          }
          else {
            uniqueContext.hide(delay, id)
          }
          return
        }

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
      const mousePos = ref<[x: number, y: number] | null>(null)
      const setMousePosByEvent = (event: any) => {
        mousePos.value = [event.clientX, event.clientY]
      }

      const alignTarget = toRef(() =>
        props?.alignPoint && mousePos.value !== null ? mousePos.value : targetEle.value,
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
        toRef(() => props.showAction!),
        toRef(() => props.hideAction!),
      )
      const clickToShow = toRef(() => showActions.value?.has('click'))
      const clickToHide = toRef(() => hideActions.value?.has('click') || hideActions.value?.has('contextmenu'))
      const triggerAlign = () => {
        openEffects.value?.onAlign(inMotion.value)
      }
      // An explicit request also refreshes the popup content
      const forceAlign = () => {
        openEffects.value?.onAlign(inMotion.value, true)
      }

      const onScroll = () => {
        if (openRef.value && props?.alignPoint && clickToHide.value) {
          triggerOpen(false)
        }
      }

      const getAlignInfo = () =>
        openEffects.value?.alignInfo.value ?? props.builtinPlacements?.[props.popupPlacement!] ?? EMPTY_ALIGN
      const alignedClassName = computed(() => {
        const alignInfo = getAlignInfo()
        const baseClassName = getAlignPopupClassName(
          props.builtinPlacements!,
          props.prefixCls!,
          alignInfo,
          props.alignPoint!,
        )
        return classNames(baseClassName, props?.getPopupClassNameFromAlign?.(alignInfo))
      })
      expose({
        nativeElement: externalForwardRef,
        popupElement: externalPopupRef,
        forceAlign,
      })

      // ========================== Stretch ===========================
      const targetWidth = shallowRef(0)
      const targetHeight = shallowRef(0)

      const syncTargetSize = () => {
        const target = targetEle.value
        if (props.stretch && target) {
          // A hidden target (e.g. `display: none`) measures 0x0, keep the last known size
          if (isDOM(target) && !isVisible(target)) {
            return
          }
          const rect = target.getBoundingClientRect()
          targetWidth.value = rect.width
          targetHeight.value = rect.height
        }
      }

      const onTargetResize = () => {
        syncTargetSize()
        triggerAlign()
      }

      // ========================== Motion ============================
      const onVisibleChanged = (visible: boolean) => {
        inMotion.value = false
        openEffects.value?.onAlign()
        props?.afterOpenChange?.(visible)
        props?.afterPopupVisibleChange?.(visible)
      }

      // We will trigger align when motion is in prepare
      const onPrepare = (element?: Element) => {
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
       * @param delay Delay to trigger open change
       * @param callback Callback if current event need additional action
       * @param ignoreCheck  Ignore current event if check return true
       */
      function wrapperAction(
        target: Record<string, any>,
        eventName: string,
        nextOpen: boolean,
        delay?: number,
        callback?: (event: Event) => void,
        ignoreCheck?: () => boolean,
      ) {
        target[eventName] = (event: any, ...args: any[]) => {
          if (!ignoreCheck || !ignoreCheck()) {
            callback?.(event)
            triggerOpen(nextOpen, delay)
          }

          // Pass to origin
          originChildProps[eventName]?.(event, ...args)
        }
      }

      // ======================= Action: Touch ========================
      const touchToShow = toRef(() => showActions.value?.has('touch'))
      const touchToHide = toRef(() => hideActions.value?.has('touch'))
      /** Used for prevent `hover` event conflict with mobile env */
      const touchedRef = shallowRef(false)
      watchEffect(() => {
        const nextCloneProps: Record<string, any> = {}
        if (touchToShow.value || touchToHide.value) {
          nextCloneProps.onTouchstart = (...args: any[]) => {
            touchedRef.value = true

            if (openRef.value && touchToHide.value) {
              triggerOpen(false)
            }
            else if (!openRef.value && touchToShow.value) {
              triggerOpen(true)
            }

            // Pass to origin
            originChildProps.onTouchstart?.(...args)
          }
        }

        // ======================= Action: Click ========================
        if (clickToShow.value || clickToHide.value) {
          nextCloneProps.onClick = (
            event: MouseEvent,
            ...args: any[]
          ) => {
            if (openRef.value && clickToHide.value) {
              triggerOpen(false)
            }
            else if (!openRef.value && clickToShow.value) {
              setMousePosByEvent(event)

              triggerOpen(true)
            }

            // Pass to origin
            originChildProps?.onClick?.(event, ...args)
            touchedRef.value = false
          }
        }
        baseActionProps.value = nextCloneProps
      })

      // ======================= Action: Hover ========================
      const hoverToShow = toRef(() => showActions.value?.has('hover'))
      const hoverToHide = toRef(() => hideActions.value?.has('hover'))

      let onPopupMouseEnter: any

      const ignoreMouseTrigger = () => {
        return touchedRef.value
      }

      watchEffect(() => {
        const { mouseEnterDelay, mouseLeaveDelay, alignPoint, focusDelay, blurDelay } = props
        const nextHoverProps: Record<string, any> = {}
        if (hoverToShow.value) {
          const onMouseEnterCallback = (event: any) => {
            setMousePosByEvent(event)
          }

          // Compatible with old browser which not support pointer event
          wrapperAction(
            nextHoverProps,
            'onMouseenter',
            true,
            mouseEnterDelay,
            onMouseEnterCallback,
            ignoreMouseTrigger,
          )
          wrapperAction(
            nextHoverProps,
            'onPointerenter',
            true,
            mouseEnterDelay,
            onMouseEnterCallback,
            ignoreMouseTrigger,
          )

          onPopupMouseEnter = (event: any) => {
            // Only trigger re-open when popup is visible
            if (
              (mergedOpen.value || inMotion.value)
              && popupEle?.value?.contains(event.target as HTMLElement)
            ) {
              triggerOpen(true, mouseEnterDelay)
            }
          }

          // Align Point
          if (alignPoint) {
            nextHoverProps.onMouseMove = (event: any) => {
              originChildProps.onMousemove?.(event)
            }
          }
        }
        else {
          onPopupMouseEnter = undefined
        }

        if (hoverToHide.value) {
          wrapperAction(
            nextHoverProps,
            'onMouseleave',
            false,
            mouseLeaveDelay,
            undefined,
            ignoreMouseTrigger,
          )
          wrapperAction(
            nextHoverProps,
            'onPointerleave',
            false,
            mouseLeaveDelay,
            undefined,
            ignoreMouseTrigger,
          )

          onPopupMouseLeave = (event: MouseEvent) => {
            const { relatedTarget } = event
            if (relatedTarget && inPopupOrChild(relatedTarget)) {
              return
            }
            triggerOpen(false, mouseLeaveDelay)
          }
        }
        else {
          onPopupMouseLeave = undefined
        }

        // ======================= Action: Focus ========================
        if (showActions.value.has('focus')) {
          wrapperAction(nextHoverProps, 'onFocus', true, focusDelay)
        }

        if (hideActions.value.has('focus')) {
          wrapperAction(nextHoverProps, 'onBlur', false, blurDelay)
        }

        // ==================== Action: ContextMenu =====================
        if (showActions.value.has('contextmenu')) {
          nextHoverProps.onContextmenu = (event: any, ...args: any[]) => {
            if (openRef.value && hideActions.value.has('contextmenu')) {
              triggerOpen(false)
            }
            else {
              setMousePosByEvent(event)
              triggerOpen(true)
            }

            event.preventDefault()

            // Pass to origin
            originChildProps.onContextmenu?.(event, ...args)
          }
        }
        hoverActionProps.value = nextHoverProps
      })

      // ============================ Perf ============================
      const rendedRef = shallowRef(false)
      watchEffect(() => {
        rendedRef.value ||= props.forceRender || mergedOpen.value || inMotion.value
      })

      const ensureOpenEffects = () => {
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
          ] = useAlign(
            effectOpen,
            popupEle as any,
            alignTarget as any,
            toRef(() => props?.popupPlacement) as any,
            toRef(() => props?.builtinPlacements) as any,
            toRef(() => props?.popupAlign) as any,
            props?.onPopupAlign,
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
            toRef(() => clickToHide.value || touchToHide.value),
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
            onAlign,
            onPopupPointerDown,
          }
        })
      }

      // Create the effects before the popup first renders (open, forceRender
      // or still in the leave motion), then let them observe the open state.
      watch(rendedRef, (rendered) => {
        if (rendered) {
          ensureOpenEffects()
        }
      }, { immediate: true, flush: 'sync' })
      watch(mergedOpen, (open) => {
        if (open) {
          ensureOpenEffects()
        }
        effectOpen.value = open
      }, { immediate: true, flush: 'sync' })
      return () => {
        // ========================== Children ==========================
        const child = filterEmpty(slots?.default?.({ open: mergedOpen.value }) ?? [])?.[0]
        // =========================== Render ===========================
        const mergedChildrenProps = {
          ...originChildProps,
          ...cloneProps.value,
        }
        // Pass props into cloneProps for nest usage
        const passedProps: Record<string, any> = {}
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
        passedEventList.forEach((eventName) => {
          if (attrs[eventName]) {
            passedProps[eventName] = (...args: any[]) => {
              mergedChildrenProps[eventName]?.(...args)
              ;(attrs as any)[eventName](...args)
            }
          }
        })

        const effects = openEffects.value
        const arrowPos: ArrowPos = {
          x: effects?.arrowX.value ?? 0,
          y: effects?.arrowY.value ?? 0,
        }
        // Child Node
        const triggerNode = createVNode(child as any, {
          ...mergedChildrenProps,
          ...passedProps,
          ref: setTargetRef,
        })
        const {
          unique,
          prefixCls,
          popup,
          popupClassName,
          popupStyle,
          zIndex,
          fresh,
          onPopupClick,
          mask,
          popupMotion,
          maskMotion,
          forceRender,
          getPopupContainer,
          stretch,
          mobile,
        } = toRaw(props)
        return (
          <>
            {triggerNode}
            {rendedRef.value && targetEle.value && (!uniqueContext || !unique || parentContext?.value) && (
              <TriggerContextProvider {...context.value}>
                <Popup
                  portal={PortalComponent}
                  ref={setPopupRef}
                  prefixCls={prefixCls!}
                  popup={popup!}
                  className={classNames(popupClassName, !isMobile.value && alignedClassName.value)}
                  style={popupStyle}
                  target={targetEle.value as any}
                  onMouseEnter={onPopupMouseEnter}
                  onMouseLeave={onPopupMouseLeave}
                  // https://github.com/ant-design/ant-design/issues/43924
                  onPointerEnter={onPopupMouseEnter}
                  zIndex={zIndex}
                  // Open
                  open={mergedOpen.value}
                  keepDom={inMotion.value}
                  fresh={fresh}
                  // Click
                  onClick={onPopupClick}
                  onEsc={onEsc}
                  onPointerDownCapture={effects?.onPopupPointerDown}
                  // Mask
                  mask={mask}
                  // Motion
                  motion={popupMotion}
                  maskMotion={maskMotion}
                  onVisibleChanged={onVisibleChanged}
                  onPrepare={onPrepare}
                  // Portal
                  forceRender={forceRender}
                  autoDestroy={mergedAutoDestroy.value}
                  getPopupContainer={getPopupContainer}
                  // Arrow
                  align={getAlignInfo()}
                  arrow={innerArrow.value!}
                  arrowPos={arrowPos}
                  // Align
                  ready={effects?.ready.value ?? false}
                  offsetX={effects?.offsetX.value ?? 0}
                  offsetY={effects?.offsetY.value ?? 0}
                  offsetR={effects?.offsetR.value ?? 0}
                  offsetB={effects?.offsetB.value ?? 0}
                  onAlign={triggerAlign}
                  // Stretch
                  stretch={stretch}
                  targetWidth={targetWidth.value / (effects?.scaleX.value ?? 1)}
                  targetHeight={targetHeight.value / (effects?.scaleY.value ?? 1)}
                  // Mobile
                  mobile={mobile}
                />
              </TriggerContextProvider>
            ) }
          </>
        )
      }
    },
  )
}

const Trigger = generateTrigger(Portal)

export { Trigger }
export default Trigger
export { default as UniqueProvider } from './UniqueProvider'
export type { UniqueProviderProps } from './UniqueProvider'
