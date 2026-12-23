import { clsx } from '@v-c/util'
import { getStylePxValue } from '@v-c/util/dist/props-util'

/** What the look of a slide depends on, see `TrackProps`. */
export interface SlideSpec {
  slideCount: number
  slidesToShow: number
  currentSlide: number
  targetSlide: number
  slideWidth?: number | string | null
  slideHeight?: number | null
  fade?: boolean
  cssEase?: string
  speed?: number
  centerMode?: boolean
  rtl?: boolean
  vertical?: boolean
  variableWidth?: boolean
  useCSS?: boolean
}

/** Whether `index` is in view. The one of a copy is outside of `0` to `slideCount - 1`. */
export function isSlideActive(spec: SlideSpec, index: number) {
  if (spec.rtl)
    index = spec.slideCount - 1 - index
  if (spec.centerMode) {
    const centerOffset = Math.floor(spec.slidesToShow / 2)
    return index > spec.currentSlide - centerOffset - 1 && index <= spec.currentSlide + centerOffset
  }
  return spec.currentSlide <= index && index < spec.currentSlide + spec.slidesToShow
}

export function getSlideClass(spec: SlideSpec, index: number, className?: any) {
  const { slideCount, currentSlide, targetSlide } = spec
  const position = spec.rtl ? slideCount - 1 - index : index

  let focusedSlide = targetSlide
  if (targetSlide < 0)
    focusedSlide = targetSlide + slideCount
  else if (targetSlide >= slideCount)
    focusedSlide = targetSlide - slideCount

  return clsx({
    'slick-slide': true,
    'slick-active': isSlideActive(spec, index),
    'slick-center': !!spec.centerMode && (position - currentSlide) % slideCount === 0,
    'slick-cloned': position < 0 || position >= slideCount,
    'slick-current': position === focusedSlide,
  }, className)
}

/** `index` is the one of the original, also for a copy. */
export function getSlideStyle(spec: SlideSpec, index: number) {
  const style: Record<string, any> = {}

  if (spec.variableWidth === undefined || spec.variableWidth === false) {
    style.width = getStylePxValue(spec.slideWidth)
  }

  if (spec.fade) {
    style.position = 'relative'
    if (spec.vertical && spec.slideHeight) {
      style.top = getStylePxValue(-index * Number.parseInt(String(spec.slideHeight), 10))
    }
    else if (spec.slideWidth) {
      style.left = getStylePxValue(-index * Number.parseInt(String(spec.slideWidth), 10))
    }
    style.opacity = spec.currentSlide === index ? 1 : 0
    style.zIndex = spec.currentSlide === index ? 999 : 998
    if (spec.useCSS) {
      style.transition = `opacity ${spec.speed}ms ${spec.cssEase}, visibility ${spec.speed}ms ${spec.cssEase}`
    }
  }

  return style
}
