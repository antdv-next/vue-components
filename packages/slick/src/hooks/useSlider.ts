import type { InnerSliderRef, SlickRef, SliderProps } from '../interface'
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { canUseDOM, validSettings } from '../utils/innerSliderUtils'

function toMediaQuery(query: { minWidth?: number, maxWidth?: number }) {
  const parts: string[] = []
  if (typeof query.minWidth === 'number') {
    parts.push(`(min-width: ${query.minWidth}px)`)
  }
  if (typeof query.maxWidth === 'number') {
    parts.push(`(max-width: ${query.maxWidth}px)`)
  }
  return parts.join(' and ')
}

function warnIfSeveral(value: number | undefined, message: string) {
  if (value! > 1 && process.env.NODE_ENV !== 'production') {
    console.warn(`${message} ${value}`)
  }
}

export default function useSlider(props: SliderProps) {
  const breakpoint = shallowRef<number | null>(null)
  const innerSliderRef = shallowRef<InnerSliderRef | null>(null)
  const responsiveMediaHandlers: Array<{ mql: MediaQueryList, listener: (e: any) => void }> = []

  const media = (query: string, handler: () => void) => {
    if (!canUseDOM()) {
      return
    }
    const mql = window.matchMedia(query)
    const listener = (e: any) => {
      if (e.matches) {
        handler()
      }
    }
    if (mql.addEventListener) {
      mql.addEventListener('change', listener)
    }
    else {
      mql.addListener(listener)
    }
    responsiveMediaHandlers.push({ mql, listener })
  }

  onMounted(() => {
    if (props.responsive) {
      const breakpoints = props.responsive.map(breakpt => breakpt.breakpoint)
      breakpoints.sort((x, y) => x - y)

      breakpoints.forEach((value, index) => {
        media(toMediaQuery({
          minWidth: index === 0 ? 0 : breakpoints[index - 1] + 1,
          maxWidth: value,
        }), () => {
          breakpoint.value = value
        })
      })

      media(toMediaQuery({ minWidth: breakpoints.slice(-1)[0] }), () => {
        breakpoint.value = null
      })
    }
  })

  onBeforeUnmount(() => {
    responsiveMediaHandlers.forEach((obj) => {
      if (obj.mql.removeEventListener) {
        obj.mql.removeEventListener('change', obj.listener)
      }
      else {
        obj.mql.removeListener(obj.listener)
      }
    })
  })

  /** The props with those of the breakpoint. `InnerSlider` has the defaults of what is not set. */
  const settings = computed<Record<string, any> | 'unslick'>(() => {
    const responsive = breakpoint.value
      ? props.responsive?.find(resp => resp.breakpoint === breakpoint.value)?.settings
      : undefined
    if (responsive === 'unslick') {
      return responsive
    }

    const result: Record<string, any> = {}
    for (const key of validSettings) {
      const value = (responsive && key in responsive ? responsive : props as any)[key]
      if (value !== undefined) {
        result[key] = value
      }
    }

    if (result.centerMode) {
      warnIfSeveral(result.slidesToScroll, 'slidesToScroll should be equal to 1 in centerMode, you are using')
      result.slidesToScroll = 1
    }
    if (result.fade) {
      warnIfSeveral(result.slidesToShow, 'slidesToShow should be equal to 1 when fade is true, you\'re using')
      warnIfSeveral(result.slidesToScroll, 'slidesToScroll should be equal to 1 when fade is true, you\'re using')
      result.slidesToShow = 1
      result.slidesToScroll = 1
    }
    if (result.variableWidth && (result.rows > 1 || result.slidesPerRow > 1)) {
      console.warn('variableWidth is not supported in case of rows > 1 or slidesPerRow > 1')
      result.variableWidth = false
    }
    return result
  })

  const exposed: SlickRef = {
    innerSlider: innerSliderRef,
    slickPrev: () => innerSliderRef.value?.slickPrev(),
    slickNext: () => innerSliderRef.value?.slickNext(),
    slickGoTo: (slide, dontAnimate = false) => innerSliderRef.value?.slickGoTo(slide, dontAnimate),
    slickPause: () => innerSliderRef.value?.pause('paused'),
    slickPlay: () => innerSliderRef.value?.autoPlay('play'),
  }

  return { innerSliderRef, settings, exposed }
}
