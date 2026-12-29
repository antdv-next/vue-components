import type { CSSMotionProps } from '@v-c/util/dist/utils/transition'
import type { CSSProperties } from 'vue'
import type { DrawerPanelEvents } from './DrawerPanel'
import type { DrawerClassNames, DrawerStyles } from './inter'
import { clsx } from '@v-c/util'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { getAttrStyleAndClass, toPropsRefs } from '@v-c/util/dist/props-util'
import { getTransitionProps } from '@v-c/util/dist/utils/transition'
import { computed, defineComponent, shallowRef, toRaw, Transition, watch } from 'vue'
import { useDrawerContext, useDrawerProvide } from './context'
import DrawerPanel from './DrawerPanel'
import useDrag from './hooks/useDrag.ts'
import useFocusable from './hooks/useFocusable.ts'
import { parseWidthHeight } from './util'

export type Placement = 'left' | 'right' | 'top' | 'bottom'

export interface PushConfig {
  distance?: number | string
}

// export type DrawerPopupProps = Partial<ExtractPropTypes<ReturnType<typeof drawerPopupProps>>>
export interface DrawerPopupProps extends DrawerPanelEvents {
  prefixCls: string
  open?: boolean
  inline?: boolean
  push?: boolean | PushConfig
  forceRender?: boolean
  autoFocus?: boolean
  focusTrap?: boolean
  keyboard?: boolean

  // Root
  rootClassName?: string
  rootStyle?: CSSProperties
  zIndex?: number

  // Drawer
  placement?: Placement
  id?: string

  width?: number | string
  height?: number | string
  /** Size of the drawer (width for left/right placement, height for top/bottom placement) */
  size?: number | string
  /** Maximum size of the drawer */
  maxSize?: number

  // Mask
  mask?: boolean
  maskClosable?: boolean
  maskClassName?: string
  maskStyle?: CSSProperties

  motion?: CSSMotionProps | ((placement: Placement | undefined) => CSSMotionProps)
  maskMotion?: CSSMotionProps

  // Events
  afterOpenChange?: (open: boolean) => void
  onClose?: (e: MouseEvent | KeyboardEvent) => void

  // classNames
  classNames?: DrawerClassNames

  // styles
  styles?: DrawerStyles
  drawerRender?: (node: any) => any

  // resizable
  /** Default size for uncontrolled resizable drawer */
  defaultSize?: number | string
  resizable?:
    | boolean
    | {
      onResize?: (size: number) => void
      onResizeStart?: (size: number) => void
      onResizeEnd?: (size: number) => void
    }

}

const DrawerPopup = defineComponent<DrawerPopupProps>(
  (props, { expose, attrs, slots }) => {
    // ================================ Refs ================================
    const panelRef = shallowRef<HTMLDivElement>()

    const {
      open,
      autoFocus,
      placement,
      push,
      maxSize,
      focusTrap,
      mask,
    } = toPropsRefs(
      props,
      'open',
      'autoFocus',
      'push',
      'placement',
      'maxSize',
      'focusTrap',
      'mask',
    )

    expose({
      panelRef,
    })

    // ========================= Focusable ==========================
    useFocusable(() => panelRef.value as any, open, autoFocus, focusTrap, mask)
    // ============================ Push ============================
    const pushed = shallowRef(false)
    // Not reactive: a child may pull while its parent's render effect unmounts it,
    // and reading a ref there would subscribe that effect.
    let openChildren = 0

    const parentContext = useDrawerContext()

    // Merge push distance
    const pushConfig = computed(() => {
      if (typeof push.value === 'boolean') {
        return push.value ? {} : { distance: 0 }
      }
      else {
        return push.value || {}
      }
    })

    const pushDistance = computed(() => pushConfig.value?.distance ?? parentContext.value?.pushDistance ?? 180)
    const mergedContext = computed(() => {
      return {
        pushDistance: pushDistance.value,
        push: () => {
          openChildren += 1
          pushed.value = true
        },
        pull: () => {
          openChildren -= 1
          pushed.value = openChildren > 0
        },
      }
    })
    useDrawerProvide(mergedContext)

    // Each open child contributes one push until it closes or unmounts.
    watch(open, (isOpen, _, onCleanup) => {
      const parent = parentContext.value
      if (isOpen && parent) {
        parent.push()
        onCleanup(() => parent.pull())
      }
    }, {
      immediate: true,
    })

    // ============================ Size ============================
    const currentSize = shallowRef<number>()

    const isHorizontal = computed(() => placement.value === 'left' || placement.value === 'right')

    // Aggregate size logic with backward compatibility using useMemo
    const mergedSize = computed(() => {
      const legacySize = isHorizontal.value ? props.width : props.height
      const nextMergedSize = props?.size ?? legacySize ?? currentSize.value ?? props?.defaultSize ?? (isHorizontal.value ? 378 : undefined)
      return parseWidthHeight(nextMergedSize)
    })

    // >>> Style
    const wrapperStyle = computed<CSSProperties>(() => {
      const nextWrapperStyle: CSSProperties = {}
      if (pushed.value && pushDistance.value) {
        switch (placement.value) {
          case 'top':
            nextWrapperStyle.transform = `translateY(${pushDistance.value}px)`
            break
          case 'bottom':
            nextWrapperStyle.transform = `translateY(${-pushDistance.value}px)`
            break
          case 'left':
            nextWrapperStyle.transform = `translateX(${pushDistance.value}px)`
            break
          default:
            nextWrapperStyle.transform = `translateX(${-pushDistance.value}px)`
            break
        }
      }
      if (isHorizontal.value) {
        const parseWidth = parseWidthHeight(mergedSize.value)
        nextWrapperStyle.width = typeof parseWidth === 'number' ? `${parseWidth}px` : parseWidth
      }
      else {
        const parseHeight = parseWidthHeight(mergedSize.value)
        nextWrapperStyle.height = typeof parseHeight === 'number' ? `${parseHeight}px` : parseHeight
      }
      return nextWrapperStyle
    })

    // =========================== Resize ===========================
    const wrapperRef = shallowRef<HTMLDivElement>()
    const isResizeable = computed(() => !!props.resizable)
    const resizeConfig = computed(() => typeof props?.resizable === 'object' ? props?.resizable : {})

    const onInternalResize = (size: number) => {
      currentSize.value = size
      resizeConfig?.value?.onResize?.(size)
    }
    const { dragElementProps, isDragging } = useDrag({
      prefixCls: computed(() => `${props.prefixCls}-resizable`),
      direction: placement as any,
      className: computed(() => props?.classNames?.dragger),
      style: computed(() => props?.styles?.dragger),
      maxSize,
      containerRef: wrapperRef,
      currentSize: mergedSize,
      onResize: onInternalResize,
      onResizeStart: size => resizeConfig?.value?.onResizeStart?.(size),
      onResizeEnd: size => resizeConfig?.value?.onResizeEnd?.(size),
    })
    return () => {
      const {
        onMouseEnter,
        onMouseOver,
        onMouseLeave,
        onClick,
        onKeyDown,
        onKeyUp,
        onFocus,
        maskMotion,
        maskStyle,
        styles,
        prefixCls,
        classNames: drawerClassNames,
        maskClassName,
        maskClosable,
        onClose,
        id,
        drawerRender,
        motion,
        rootStyle,
        rootClassName,
        zIndex,
        inline,
        mask,
      } = toRaw(props)
      const { className, style, restAttrs } = getAttrStyleAndClass(attrs)

      const maskMotionProps = getTransitionProps(maskMotion?.name, maskMotion)
      const onMaskClose = (e: MouseEvent) => {
        if (maskClosable && open.value) {
          onClose?.(e)
        }
      }

      // ============================ Mask ============================
      const maskNode = (
        <Transition
          key="mask"
          {...maskMotionProps}
        >
          <div
            v-show={open.value}
            class={clsx(
              `${prefixCls}-mask`,
              drawerClassNames?.mask,
              maskClassName,
            )}
            style={[
              maskStyle,
              styles?.mask,
            ]}
            onClick={onMaskClose}
          />
        </Transition>
      )

      // =========================== Events ===========================
      const eventHandlers = {
        onMouseEnter,
        onMouseOver,
        onMouseLeave,
        onClick,
        onKeyDown,
        onKeyUp,
        onFocus,
      }

      // =========================== Render ==========================
      // >>>>> Panel
      const content = (
        <DrawerPanel
          id={id}
          prefixCls={prefixCls}
          class={clsx(className, drawerClassNames?.section)}
          style={[style, styles?.section]}
          {...restAttrs}
          {...eventHandlers}
        >
          {slots?.default?.()}
        </DrawerPanel>
      )

      // =========================== Panel ============================
      const motionProps = typeof motion === 'function' ? motion(placement.value) : motion
      const panelMotionProps = getTransitionProps(motionProps?.name, motionProps)
      const panelNode = (
        <Transition
          {...panelMotionProps}
          onAfterEnter={() => {
            props?.afterOpenChange?.(true)
          }}
          onAfterLeave={() => {
            props?.afterOpenChange?.(false)
          }}
        >
          <div
            v-show={open.value}
            ref={wrapperRef}
            class={clsx(
              `${prefixCls}-content-wrapper`,
              isDragging.value && `${prefixCls}-content-wrapper-dragging`,
              drawerClassNames?.wrapper,
            )}
            style={[
              wrapperStyle.value,
              styles?.wrapper,
            ]}
            {
              ...pickAttrs(restAttrs, { data: true })
            }
          >
            {isResizeable.value && <div {...dragElementProps.value} />}
            {drawerRender ? drawerRender(content) : content}
          </div>
        </Transition>
      )

      // >>>>> Container
      const containerStyle: CSSProperties = {
        ...rootStyle,
      }
      if (zIndex) {
        containerStyle.zIndex = zIndex
      }

      return (
        <div
          class={clsx(
            prefixCls,
            `${prefixCls}-${placement.value}`,
            rootClassName,
            {
              [`${prefixCls}-open`]: open.value,
              [`${prefixCls}-inline`]: inline,
            },
          )}
          style={containerStyle}
          tabindex={-1}
          ref={panelRef}
        >
          {mask && maskNode}
          {panelNode}
        </div>
      )
    }
  },
  {
    name: 'DrawerPopup',
    inheritAttrs: false,
  },
)

export default DrawerPopup
