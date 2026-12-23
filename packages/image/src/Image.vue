<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { CoverConfig, ImageElementProps, ImageProps, ImageSlots, PreviewConfig } from './interface'
import { clsx, isVueRenderable, omit } from '@v-c/util'
import useControlled from '@v-c/util/dist/hooks/useControlled'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { getStylePxValue } from '@v-c/util/dist/props-util'
import { computed, shallowRef, toRef, useAttrs } from 'vue'
import { COMMON_PROPS } from './common'
import { usePreviewGroupContext } from './context'
import useRegisterImage from './hooks/useRegisterImage'
import useScopeIdAttrs from './hooks/useScopeIdAttrs'
import useStatus from './hooks/useStatus'
import { toRenderFunction } from './objectSlot'
import Preview from './Preview/Preview.vue'

defineOptions({ name: 'Image', inheritAttrs: false })

const props = withDefaults(defineProps<ImageProps>(), {
  prefixCls: 'vc-image',
  preview: true,
  classNames: () => ({}),
  styles: () => ({}),
  placeholder: undefined,
})

const slots = defineSlots<ImageSlots>()

const attrs = useAttrs()
const renderNode = useRenderNode()
const scopeIdAttrs = useScopeIdAttrs()
const groupContext = usePreviewGroupContext()

// ========================== Preview ===========================
const canPreview = computed(() =>
  !!props.preview && (!groupContext || groupContext.canPreview.value),
)

const mergedPreviewConfig = computed<PreviewConfig>(() => {
  if (props.preview && typeof props.preview === 'object') {
    return props.preview
  }
  return {}
})

// ============================ Open ============================
const [isShowPreview, setShowPreview] = useControlled(() => mergedPreviewConfig.value.open)

const mousePosition = shallowRef<null | { x: number, y: number }>(null)

function triggerPreviewOpen(nextOpen: boolean) {
  setShowPreview(nextOpen)
  mergedPreviewConfig.value.onOpenChange?.(nextOpen)
}

function onPreviewClose() {
  triggerPreviewOpen(false)
  mousePosition.value = null
}

// ========================= ImageProps =========================
const src = computed(() => mergedPreviewConfig.value.src ?? props.src)
const [getImgRef, srcAndOnload, status, isError, onImgError] = useStatus({
  src: toRef(props, 'src'),
  fallback: toRef(props, 'fallback'),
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
function openPreview(target: HTMLElement) {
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
}

function onRootClick(e: MouseEvent) {
  if (canPreview.value) {
    openPreview((e.currentTarget || e.target) as HTMLElement)
  }
  props.onClick?.(e)
}

// ======================= Keyboard Preview =====================
function onPreviewKeyDown(event: KeyboardEvent) {
  props.onKeydown?.(event)

  if (!canPreview.value) {
    return
  }

  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    openPreview(event.target as HTMLElement)
  }
}

// =========================== Render ===========================
/** Test Utils prints the comment of a `v-if`, but not this one. */
const emptyNode = null

const rootAttrs = computed(() => {
  // Reading a key is what tracks `attrs` in the Virtual DOM, listing them is not
  const { class: _class, style: _style, ...restAttrs } = attrs
  return Object.assign({}, scopeIdAttrs, pickAttrs(omit(restAttrs, COMMON_PROPS as any), false))
})

function getRootClass() {
  const { prefixCls } = props
  return clsx(prefixCls, props.rootClassName, props.classNames?.root, isError.value && `${prefixCls}-error`)
}

function getRootStyle(): CSSProperties {
  return {
    width: getStylePxValue(props.width),
    height: getStylePxValue(props.height),
    ...props.styles?.root,
  }
}

function getImgClass() {
  const { prefixCls } = props
  return clsx(
    `${prefixCls}-img`,
    props.placeholder === true && `${prefixCls}-img-placeholder`,
    props.classNames?.image,
    attrs.class as string,
  )
}

function getImgStyle(): any {
  return [
    props.height ? { height: getStylePxValue(props.height) } : null,
    props.styles?.image,
    attrs.style,
  ]
}

// Not a computed: `slots` is not reactive in the Virtual DOM, so it would keep the first answer
// when the slot shows up or goes away.
function isCustomPlaceholder() {
  return !!slots.placeholder || (isVueRenderable(props.placeholder) && props.placeholder !== true)
}

function getCoverConfig(): CoverConfig {
  const { cover } = mergedPreviewConfig.value
  return cover && typeof cover === 'object' && ('coverNode' in cover || 'placement' in cover)
    ? cover as CoverConfig
    : { coverNode: cover }
}

function getCoverClass() {
  const { prefixCls } = props
  return clsx(`${prefixCls}-cover`, props.classNames?.cover, `${prefixCls}-cover-${getCoverConfig().placement || 'center'}`)
}

function getImageRender(): any {
  if (slots.image) {
    return toRenderFunction(() => slots.image, 'imageNode')
  }
  return slots.imageRender && ((originNode: any, info: any) => slots.imageRender?.(originNode, info))
}

function getActionsRender() {
  return toRenderFunction(() => slots.actions ?? slots.actionsRender, 'actionsNode')
}

function getRestPreviewProps() {
  const {
    src: _previewSrc,
    open: _previewOpen,
    onOpenChange: _onPreviewOpenChange,
    cover: _cover,
    rootClassName: _previewRootCls,
    ...restPreviewProps
  } = mergedPreviewConfig.value
  return restPreviewProps as any
}
</script>

<template>
  <div
    v-bind="rootAttrs"
    :class="getRootClass()"
    :role="canPreview ? 'button' : ($attrs.role as string)"
    :tabindex="canPreview && $attrs.tabIndex == null ? 0 : ($attrs.tabIndex as number)"
    :aria-label="canPreview ? ($attrs['aria-label'] as string) ?? imgCommonProps.alt : ($attrs['aria-label'] as string)"
    :style="getRootStyle()"
    @click="onRootClick"
    @keydown="onPreviewKeyDown"
  >
    <img
      v-bind="(imgCommonProps as any)"
      :ref="(getImgRef as any)"
      :src="srcAndOnload.src"
      :class="getImgClass()"
      :style="getImgStyle()"
      :width="width"
      :height="height"
      @load="srcAndOnload.onLoad?.()"
      @error="onImgError"
    >
    <div v-if="isCustomPlaceholder() && status === 'loading'" aria-hidden="true" :class="`${prefixCls}-placeholder`">
      <slot v-if="$slots.placeholder" name="placeholder" />
      <component :is="renderNode(placeholder)" v-else />
    </div>
    <div
      v-if="mergedPreviewConfig.cover !== false && canPreview"
      :class="getCoverClass()"
      :style="styles?.cover"
    >
      <slot v-if="$slots.cover" name="cover" />
      <component :is="renderNode(getCoverConfig().coverNode)" v-else />
    </div>
  </div>
  <Preview
    v-if="!groupContext && canPreview"
    :open="isShowPreview"
    :prefix-cls="previewPrefixCls ?? `${prefixCls}-preview`"
    :on-close="onPreviewClose"
    :mouse-position="mousePosition"
    :src="src"
    :src-failed="srcFailed"
    :alt="imgCommonProps.alt"
    :image-info="({ width, height } as any)"
    :fallback="fallback"
    :img-common-props="imgCommonProps"
    :image-render="getImageRender()"
    :actions-render="getActionsRender()"
    v-bind="getRestPreviewProps()"
    :class-names="classNames?.popup"
    :styles="styles?.popup"
    :root-class-name="clsx(mergedPreviewConfig.rootClassName, rootClassName)"
  />
  <component :is="emptyNode" v-else />
</template>
