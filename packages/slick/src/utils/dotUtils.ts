import type { DotsProps } from '../interface'
import { clamp } from './innerSliderUtils'

type DotSpec = Pick<DotsProps, 'slideCount' | 'slidesToScroll' | 'slidesToShow' | 'currentSlide' | 'infinite'>

export function getDotCount(spec: Omit<DotSpec, 'currentSlide'>) {
  if (spec.infinite) {
    return Math.ceil(spec.slideCount / spec.slidesToScroll)
  }
  return Math.ceil((spec.slideCount - spec.slidesToShow) / spec.slidesToScroll) + 1
}

/** Whether the dot stands for the slide in view. */
export function isDotActive({ infinite, slidesToScroll, slideCount, currentSlide }: DotSpec, index: number) {
  const last = (index + 1) * slidesToScroll - 1
  const rightBound = infinite ? last : clamp(last, 0, slideCount - 1)
  const first = rightBound - (slidesToScroll - 1)
  return infinite
    ? currentSlide >= first && currentSlide <= rightBound
    : currentSlide === clamp(first, 0, slideCount - 1)
}
