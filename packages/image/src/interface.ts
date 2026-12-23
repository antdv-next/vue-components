import type { PortalProps } from '@v-c/portal'
import type { VueNode } from '@v-c/util/dist/type'
import type { CSSProperties } from 'vue'
import type { TransformAction, TransformType } from './hooks/useImageTransform'

/**
 * Used for PreviewGroup passed image data
 */
export type ImageElementProps = Pick<
  HTMLImageElement,
  | 'src'
  | 'crossOrigin'
  | 'decoding'
  | 'draggable'
  | 'loading'
  | 'referrerPolicy'
  | 'sizes'
  | 'srcset'
  | 'useMap'
  | 'alt'
  | 'fetchPriority'
>

export interface PreviewImageElementProps {
  data: ImageElementProps
  canPreview: boolean
  /** The image has already failed to load the `src` of `data` */
  failed?: boolean
}

export type InternalItem = PreviewImageElementProps & {
  id?: string
}

export type RegisterImage = (id: string, data: PreviewImageElementProps) => VoidFunction

export type OnGroupPreview = (id: string, imageSrc: string, mouseX: number, mouseY: number) => void

export type FooterSemanticName = 'footer' | 'actions'

// Note: if you want to add `action`,
// pls contact @zombieJ or @thinkasany first.
export type PreviewSemanticName = 'root' | 'mask' | 'body' | 'close' | FooterSemanticName

export interface OperationIcons {
  rotateLeft?: VueNode
  rotateRight?: VueNode
  zoomIn?: VueNode
  zoomOut?: VueNode
  close?: VueNode
  prev?: VueNode
  next?: VueNode
  /** @deprecated Please use `prev` instead */
  left?: VueNode
  /** @deprecated Please use `next` instead */
  right?: VueNode
  flipX?: VueNode
  flipY?: VueNode
}

export interface Actions {
  onActive: (offset: number) => void
  onFlipY: () => void
  onFlipX: () => void
  onRotateLeft: () => void
  onRotateRight: () => void
  onZoomOut: () => void
  onZoomIn: () => void
  onClose: () => void
  onReset: () => void
}

export interface ToolbarRenderInfoType {
  icons: {
    prevIcon?: VueNode
    nextIcon?: VueNode
    flipYIcon: VueNode
    flipXIcon: VueNode
    rotateLeftIcon: VueNode
    rotateRightIcon: VueNode
    zoomOutIcon: VueNode
    zoomInIcon: VueNode
  }
  actions: Actions
  transform: TransformType
  current: number
  total: number
  image: ImgInfo
}

export interface InternalPreviewConfig {
  // Semantic
  /** Better to use `classNames.root` instead */
  rootClassName?: string

  // Image
  src?: string
  alt?: string

  // Scale
  scaleStep?: number
  minScale?: number
  maxScale?: number

  /** Whether to enable mouse wheel zoom. Default is true. */
  wheel?: boolean

  // Display
  motionName?: string
  open?: boolean
  getContainer?: PortalProps['getContainer']
  zIndex?: number
  maskClosable?: boolean
  afterOpenChange?: (open: boolean) => void

  // Focus
  focusTrap?: boolean

  // Operation
  movable?: boolean
  icons?: OperationIcons
  closeIcon?: VueNode | (() => VueNode) | boolean | null

  onTransform?: (info: { transform: TransformType, action: TransformAction }) => void

  // Render
  countRender?: (current: number, total: number) => VueNode
  imageRender?: (
    originalNode: VueNode,
    info: { transform: TransformType, current?: number, image: ImgInfo },
  ) => VueNode
  actionsRender?: (
    originalNode: VueNode,
    info: ToolbarRenderInfoType,
  ) => VueNode
}

export interface PreviewProps extends InternalPreviewConfig {
  // Misc
  prefixCls: string

  classNames?: Partial<Record<PreviewSemanticName, string>>
  styles?: Partial<Record<PreviewSemanticName, CSSProperties>>

  // Origin image Info
  imageInfo?: {
    width: number | string
    height: number | string
  }
  fallback?: string
  /** `src` already failed to load outside of the preview */
  srcFailed?: boolean

  // Preview image
  imgCommonProps?: Record<string, any>
  width?: string | number
  height?: string | number

  // Pagination
  current?: number
  count?: number
  onChange?: (current: number, prev: number) => void

  // Events
  onClose?: () => void

  // Display
  mousePosition: null | { x: number, y: number }
}

export interface CloseBtnProps {
  prefixCls: string
  icon?: VueNode | (() => VueNode)
  onClick: (e: MouseEvent) => void
  className?: string
  style?: CSSProperties
}

export interface PrevNextProps {
  prefixCls: string
  onActive: (offset: number) => void
  current: number
  count: number
  icons: OperationIcons
}

export interface FooterProps extends Actions {
  prefixCls: string
  showProgress: boolean
  countRender?: PreviewProps['countRender']
  actionsRender?: PreviewProps['actionsRender']
  current: number
  count: number
  showSwitch: boolean
  icons: PreviewProps['icons']
  scale: number
  minScale: number
  maxScale: number
  image: ImgInfo
  transform: TransformType

  // Style
  classNames: Record<string, string | undefined>
  styles: Record<string, CSSProperties | undefined>
}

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

export interface ImageProps extends
  // Not props at runtime, `COMMON_PROPS` picks them from the attributes
  /* @vue-ignore */ Partial<Omit<ImageElementProps, 'src'>> {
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
  placeholder?: boolean | VueNode | (() => VueNode)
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

export interface GroupPreviewConfig extends Omit<InternalPreviewConfig, 'imageRender'> {
  current?: number
  imageRender?: (
    originalNode: VueNode,
    info: { transform: TransformType, current: number, image: ImgInfo },
  ) => VueNode
  onOpenChange?: (value: boolean, info: { current: number }) => void
  onChange?: (current: number, prevCurrent: number) => void
}

export interface PreviewGroupProps {
  previewPrefixCls?: string
  classNames?: {
    popup?: Partial<Record<PreviewSemanticName, string>>
  }

  styles?: {
    popup?: Partial<Record<PreviewSemanticName, CSSProperties>>
  }

  icons?: PreviewProps['icons']
  items?: (string | ImageElementProps)[]
  fallback?: string
  preview?: boolean | GroupPreviewConfig
  children?: VueNode | (() => VueNode)
}

// ============================ Slots ============================
type ImageRenderInfo = Parameters<NonNullable<InternalPreviewConfig['imageRender']>>[1]

/**
 * Slots that a template can use. The render functions work as slots of the same name too,
 * most of them with positional arguments, of which a template only gets the first one.
 */
export interface PreviewSlots {
  /** `imageRender`, with an object to destructure */
  image?: (props: ImageRenderInfo & { imageNode: any }) => any
  /** `actionsRender`, with an object to destructure */
  actions?: (props: ToolbarRenderInfoType & { actionsNode: any }) => any
  /** `countRender`, with an object to destructure */
  count?: (props: { current: number, total: number }) => any
}

export interface ImageSlots extends Omit<PreviewSlots, 'count'> {
  cover?: () => any
  placeholder?: () => any
  imageRender?: (originalNode: any, info: ImageRenderInfo) => any
  actionsRender?: (props: ToolbarRenderInfoType & { actionsNode: any }) => any
}

export interface PreviewGroupSlots extends PreviewSlots {
  default?: () => any
  actionsRender?: (originalNode: any, info: ToolbarRenderInfoType) => any
  countRender?: (current: number, total: number) => any
}

/**
 * What `PreviewGroup` tells its preview, which reads it on its own. The object itself stays
 * the same, so a change does not render the group.
 */
export interface GroupPreviewState {
  readonly data: ImageElementProps | undefined
  readonly count: number
  readonly current: number
  readonly open: boolean
  readonly mousePosition: null | { x: number, y: number }
  readonly srcFailed: boolean
  onClose: () => void
  onChange: (current: number, prev: number) => void
}
