import type { VueNode } from '@v-c/util/dist/type'
import type { CSSProperties } from 'vue'
import type { TransformType } from './hooks/useImageTransform'
import type { ImageElementProps } from './interface'
import type { InternalPreviewConfig, PreviewSemanticName, ToolbarRenderInfoType } from './Preview'
import { clsx, isVueRenderable, omit, useScopeIdAttrs } from '@v-c/util'
import useMergedState from '@v-c/util/dist/hooks/useMergedState'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { getAttrStyleAndClass, getStylePxValue } from '@v-c/util/dist/props-util'
import { computed, defineComponent, shallowRef, toRaw, toRef } from 'vue'
import { COMMON_PROPS } from './common'
import { usePreviewGroupContext } from './context'
import useRegisterImage from './hooks/useRegisterImage'
import useStatus from './hooks/useStatus'
import Preview from './Preview/index'

export interface ImgInfo {
  url: string
  alt: string
  width: string | number
  height: string | number
}

export interface CoverConfig {
  coverNode?: VueNode
  placement?: 'top' | 'bottom' | 'center'
}

export interface PreviewConfig extends Omit<InternalPreviewConfig, 'countRender'> {
  cover?: VueNode | CoverConfig | false

  // Similar to InternalPreviewConfig but not have `current`
  imageRender?: (
    originalNode: VueNode,
    info: { transform: TransformType, image: ImgInfo },
  ) => VueNode

  // Similar to InternalPreviewConfig but not have `current` and `total`
  actionsRender?: (
    originalNode: VueNode,
    info: Omit<ToolbarRenderInfoType, 'current' | 'total'>,
  ) => VueNode

  onOpenChange?: (open: boolean) => void
}

export type SemanticName = 'root' | 'image' | 'cover'

export interface ImageProps extends Partial<Omit<ImageElementProps, 'src'>> {
  // Misc
  prefixCls?: string
  previewPrefixCls?: string

  // Styles
  rootClassName?: string
  classNames?: Partial<
    Record<SemanticName, string> & {
      popup?: Partial<Record<PreviewSemanticName, string>>
    }
  >
  styles?: Partial<
    Record<SemanticName, CSSProperties> & {
      popup?: Partial<Record<PreviewSemanticName, CSSProperties>>
    }
  >

  // Image
  src?: string
  placeholder?: boolean | VueNode
  fallback?: string

  // Preview
  preview?: boolean | PreviewConfig

  // Events
  onClick?: (e: MouseEvent) => void
  onError?: (e: Event) => void
  onKeydown?: (e: KeyboardEvent) => void

  width?: string | number
  height?: string | number
  fetchPriority?: HTMLImageElement['fetchPriority']
}

const defaults = {
  prefixCls: 'vc-image',
  preview: true,
  classNames: {},
  styles: {},
} as any

const Image = defineComponent<ImageProps>(
  (props = defaults, { attrs, slots }) => {
    const scopeIdAttrs = useScopeIdAttrs()
    const groupContext = usePreviewGroupContext()

    const prefixCls = computed(() => props.prefixCls ?? 'vc-image')
    const previewPrefixCls = computed(() => props.previewPrefixCls ?? `${prefixCls.value}-preview`)

    // ========================== Preview ===========================
    const canPreview = computed(() =>
      !!props.preview && (!groupContext || groupContext.canPreview.value),
    )

    const mergedPreviewConfig = computed<PreviewConfig>(() => {
      if (props.preview && typeof props.preview === 'object') {
        return props.preview
      }
      return {} as any
    })

    const previewSrc = computed(() => mergedPreviewConfig.value.src)
    const previewOpen = computed(() => mergedPreviewConfig.value.open)

    const cover = computed(() => mergedPreviewConfig.value.cover)

    const previewRootClassName = computed(() => mergedPreviewConfig.value.rootClassName)

    // ============================ Open ============================
    const [isShowPreview, setShowPreview] = useMergedState<boolean>(!!previewOpen.value, {
      value: previewOpen as any,
    })

    const mousePosition = shallowRef<null | { x: number, y: number }>(null)

    const triggerPreviewOpen = (nextOpen: boolean) => {
      setShowPreview(nextOpen)
      mergedPreviewConfig.value.onOpenChange?.(nextOpen)
    }

    const onPreviewClose = () => {
      triggerPreviewOpen(false)
      mousePosition.value = null
    }

    // ========================= ImageProps =========================
    // A getter instead of a computed: `slots` is not reactive, so a computed would keep the
    // first answer when the slot shows up or goes away.
    const isCustomPlaceholder = toRef(() =>
      !!slots.placeholder || (isVueRenderable(props.placeholder) && props.placeholder !== true),
    )

    const src = computed(() => previewSrc.value ?? props.src)
    const [getImgRef, srcAndOnload, status, isError, onImgError] = useStatus({
      src: computed(() => props.src),
      fallback: computed(() => props.fallback),
      onError: e => props.onError?.(e),
    })

    const imgCommonProps = computed(() => {
      const obj: ImageElementProps = {} as any
      COMMON_PROPS.forEach((prop) => {
        const fromProps = (props as any)[prop]
        const fromAttrs = (attrs as any)[prop]
        const val = fromProps !== undefined ? fromProps : fromAttrs
        if (val !== undefined) {
          (obj as any)[prop] = val
        }
      })
      return obj
    })

    // ========================== Register ==========================
    const registerData = computed<ImageElementProps>(() => ({
      ...imgCommonProps.value,
      src: src.value,
    } as ImageElementProps))

    // Saves the preview from finding out on its own once it is opened
    const srcFailed = computed(() => isError.value && src.value === props.src)

    const imageId = useRegisterImage(canPreview, registerData, srcFailed)

    // ========================== Preview ===========================
    const onPreview = (e: MouseEvent) => {
      const target = (e.currentTarget || e.target) as HTMLElement
      const rect = target.getBoundingClientRect()
      const left = rect.x + rect.width / 2
      const top = rect.y + rect.height / 2

      if (groupContext) {
        groupContext.onPreview(imageId, src.value || '', left, top)
      }
      else {
        mousePosition.value = { x: left, y: top }
        triggerPreviewOpen(true)
      }

      props.onClick?.(e)
    }

    const onInternalClick = (e: MouseEvent) => {
      props.onClick?.(e)
    }

    // ======================= Keyboard Preview =====================
    const onPreviewKeyDown = (event: KeyboardEvent) => {
      props.onKeydown?.(event)

      if (!canPreview.value) {
        return
      }

      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()

        const rect = (event.target as HTMLDivElement).getBoundingClientRect()
        const left = rect.x + rect.width / 2
        const top = rect.y + rect.height / 2

        if (groupContext) {
          groupContext.onPreview(imageId, src.value || '', left, top)
        }
        else {
          mousePosition.value = {
            x: left,
            y: top,
          }
          triggerPreviewOpen(true)
        }
      }
    }

    // =========================== Render ===========================
    return () => {
      const { width, height } = toRaw(props)
      const { className, style: attrStyle, restAttrs } = getAttrStyleAndClass(attrs)
      const rootAttrs = pickAttrs(omit(restAttrs, COMMON_PROPS), false)

      const coverPlacement
        = typeof cover.value === 'object' && cover.value && (cover.value as any).placement
          ? ((cover.value as CoverConfig).placement || 'center')
          : 'center'

      const coverNode
        = slots.cover?.()
          || (typeof cover.value === 'object' && cover.value && (cover.value as any).coverNode
            ? (cover.value as CoverConfig).coverNode
            : (cover.value as VueNode))

      const imgStyle = [
        height ? { height: getStylePxValue(height) } : null,
        props.styles?.image,
        attrStyle,
      ]

      const rootStyle: CSSProperties = {
        width: getStylePxValue(width) as any,
        height: getStylePxValue(height) as any,
        ...(props.styles?.root ?? {}),
      }

      const rootCls = clsx(
        prefixCls.value,
        props.rootClassName,
        props.classNames?.root,
        {
          [`${prefixCls.value}-error`]: isError.value,
        },
      )

      const imgCls = clsx(
        `${prefixCls.value}-img`,
        {
          [`${prefixCls.value}-img-placeholder`]: props.placeholder === true,
        },
        props.classNames?.image,
        className,
      )

      const imageRender = slots.imageRender
        ? ((originNode: VueNode, info: any) => slots.imageRender?.(originNode, info)) as any
        : mergedPreviewConfig.value.imageRender

      const placeholderNode = slots.placeholder?.() ?? (props.placeholder === true ? null : props.placeholder)

      const actionsRender = slots.actionsRender
        ? ((originNode: VueNode, info: any) =>
            slots.actionsRender?.({
              actionsNode: originNode,
              ...info,
            })) as any
        : mergedPreviewConfig.value.actionsRender

      const previewProps = mergedPreviewConfig.value
      const {
        src: _previewSrc,
        open: _previewOpen,
        onOpenChange: _onPreviewOpenChange,
        cover: _cover,
        rootClassName: _previewRootCls,
        ...restPreviewProps
      } = previewProps as any

      return (
        <>
          <div
            {...scopeIdAttrs}
            {...rootAttrs}
            class={rootCls}
            onClick={canPreview.value ? onPreview : onInternalClick}
            role={canPreview.value ? 'button' : restAttrs.role}
            tabindex={canPreview.value && restAttrs.tabIndex == null ? 0 : restAttrs.tabIndex}
            aria-label={canPreview.value ? restAttrs['aria-label'] ?? imgCommonProps.value.alt : restAttrs['aria-label']}
            onKeydown={onPreviewKeyDown}
            style={rootStyle}
          >
            <img
              {...imgCommonProps.value}
              src={(srcAndOnload.value as any).src}
              class={imgCls}
              style={imgStyle as any}
              ref={getImgRef as any}
              width={width}
              height={height}
              onLoad={(srcAndOnload.value as any).onLoad}
              onError={onImgError}
            />

            {/* Check the placeholder first, so images without one don't render again once loaded */}
            {isCustomPlaceholder.value && status.value === 'loading' && (
              <div aria-hidden="true" class={`${prefixCls.value}-placeholder`}>
                {placeholderNode}
              </div>
            )}

            {/* Preview Click Mask */}
            {cover.value !== false && canPreview.value && (
              <div
                class={clsx(
                  `${prefixCls.value}-cover`,
                  props.classNames?.cover,
                  `${prefixCls.value}-cover-${coverPlacement}`,
                )}
                style={props.styles?.cover}
              >
                {coverNode}
              </div>
            )}
          </div>

          {!groupContext && canPreview.value && (
            <Preview
              aria-hidden={!isShowPreview.value}
              open={isShowPreview.value}
              prefixCls={previewPrefixCls.value}
              onClose={onPreviewClose}
              mousePosition={mousePosition.value}
              src={src.value}
              srcFailed={srcFailed.value}
              alt={imgCommonProps.value.alt as any}
              imageInfo={{ width: props.width as any, height: props.height as any }}
              fallback={props.fallback}
              imgCommonProps={imgCommonProps.value as any}
              imageRender={imageRender as any}
              actionsRender={actionsRender as any}
              {...restPreviewProps}
              classNames={props.classNames?.popup}
              styles={props.styles?.popup}
              rootClassName={clsx(previewRootClassName.value, props.rootClassName)}
            />
          )}
        </>
      )
    }
  },
  {
    name: 'Image',
    inheritAttrs: false,
  },
)

export default Image
