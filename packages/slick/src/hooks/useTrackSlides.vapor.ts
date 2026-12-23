import type { SlideData, TrackProps } from '../interface'
import type { SlideSpec } from '../utils/slideUtils'
import { computed } from 'vue'
import { getPostClones, getPreClones, lazyEndIndex, lazyStartIndex } from '../utils/innerSliderUtils'
import { getSlideClass, getSlideStyle, isSlideActive } from '../utils/slideUtils'

/** `useTrackSlides` for Vapor: only data, each slide and each copy renders its own content. */
export default function useTrackSlides(props: TrackProps) {
  /** Read once for all the slides. */
  const spec = computed<SlideSpec>(() => ({
    slideCount: props.slideCount,
    slidesToShow: props.slidesToShow,
    currentSlide: props.currentSlide,
    targetSlide: props.targetSlide,
    slideWidth: props.slideWidth,
    slideHeight: props.slideHeight,
    fade: props.fade,
    cssEase: props.cssEase,
    speed: props.speed,
    centerMode: props.centerMode,
    rtl: props.rtl,
    vertical: props.vertical,
    variableWidth: props.variableWidth,
    useCSS: props.useCSS,
  }))

  const slides = computed(() => {
    const children: SlideData[] = props.children
    const count = children.length
    const createSlide = (name: string, index: number, position: number) => {
      const outline = name === 'original' ? { outline: 'none' } : undefined
      return {
        key: `${name}${position}`,
        position,
        cloned: name !== 'original',
        rows: children[index].rows,
        isLoaded: () => {
          const { lazyLoad, lazyLoadedList } = props
          if (!lazyLoad || lazyLoadedList.includes(index))
            return true
          if (name === 'original')
            return false
          // A copy also shows what is about to come into view
          return index - count >= lazyStartIndex(props) || (position >= count && position < lazyEndIndex(props))
        },
        getClass: () => getSlideClass(spec.value, position),
        isHidden: () => !isSlideActive(spec.value, position),
        getStyle: () => ({ ...outline, ...getSlideStyle(spec.value, index) }),
        onClick: () => props.focusOnSelect?.({
          message: 'children',
          index,
          slidesToScroll: props.slidesToScroll,
          currentSlide: props.currentSlide,
        }),
      }
    }

    const result = children.map((_, index) => createSlide('original', index, index))
    if (props.infinite && count > 1 && props.fade === false && !props.unslick) {
      const clones = {
        infinite: true,
        slideCount: props.slideCount,
        slidesToShow: props.slidesToShow,
        centerMode: props.centerMode,
        variableWidth: props.variableWidth,
      }
      const before = Math.min(getPreClones(clones), count)
      const after = Math.min(getPostClones(clones), count)
      for (let i = 1; i <= before; i++)
        result.unshift(createSlide('precloned', count - i, -i))
      for (let i = 0; i < after; i++)
        result.push(createSlide('postcloned', i, count + i))
    }
    return props.rtl ? result.reverse() : result
  })

  return { slides, renderSlides: undefined }
}
