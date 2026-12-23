import type { AutoPlayType, InnerSliderProps, InnerSliderRef, InnerSliderState, PauseType, SlickProps } from '../interface'
import { debounce } from 'es-toolkit'
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, shallowRef, watch } from 'vue'
import initialState from '../initial-state'
import {
  canGoNext,
  changeSlide as changeSlideUtil,
  getHeight,
  getOnDemandLazySlides,
  getPostClones,
  getPreClones,
  getTrackCSS,
  getTrackLeft,
  initializedState,
  keyHandler as keyHandlerUtil,
  slideHandler as slideHandlerUtil,
  swipeEnd as swipeEndUtil,
  swipeMove as swipeMoveUtil,
  swipeStart as swipeStartUtil,
  validSettings,
} from '../utils/innerSliderUtils'

export default function useInnerSlider(props: InnerSliderProps) {
  const listRef = shallowRef<HTMLDivElement | null>(null)
  const trackRef = shallowRef<HTMLDivElement | null>(null)
  const callbackTimers: Array<ReturnType<typeof setTimeout>> = []
  let autoplayTimer: ReturnType<typeof setInterval> | null = null
  let lazyLoadTimer: ReturnType<typeof setInterval> | null = null
  let animationEndCallback: ReturnType<typeof setTimeout> | null = null
  let debouncedResize: any = null
  let ro: ResizeObserver | null = null
  let asNavForIndex: number | null = null
  let clickable = true

  const mergedProps = computed(() => {
    const merged: Record<string, any> = {}
    for (const key of [...validSettings, 'onLazyLoad', 'onSwipe'])
      merged[key] = (props as any)[key]
    return merged as Required<SlickProps>
  })

  const noSlides: any[] = []
  const getSlides = () => props.slides ?? noSlides

  const state = reactive<InnerSliderState>({
    ...initialState,
    currentSlide: mergedProps.value.initialSlide ?? 0,
    targetSlide: mergedProps.value.initialSlide ?? 0,
    slideCount: 0,
  })

  const setState = (nextState: Partial<InnerSliderState>, callback?: () => void) => {
    Object.assign(state, nextState)
    if (callback) {
      nextTick(callback)
    }
  }

  const getSpec = (extra?: Record<string, any>) => ({
    ...mergedProps.value,
    ...state,
    listRef: listRef.value,
    trackRef: trackRef.value,
    slideCount: getSlides().length,
    ...extra,
  })

  let isHeightAdapted = false

  const adaptHeight = () => {
    const list = listRef.value
    if (!list) {
      return
    }
    const { adaptiveHeight, vertical, unslick } = mergedProps.value
    // With `vertical` the list has the height of all the slides that it shows
    const slide = adaptiveHeight && !vertical
      ? list.querySelector<HTMLElement>(`[data-index="${state.currentSlide}"]`)
      : null
    if (slide) {
      list.style.height = `${getHeight(slide)}px`
    }
    else if (isHeightAdapted && (!vertical || unslick)) {
      // Vue does not know about it, and only writes one of its own with `vertical`
      list.style.height = ''
    }
    isHeightAdapted = !!slide
  }

  const updateState = (
    spec: Record<string, any>,
    setTrackStyle: boolean,
    callback?: () => void,
  ) => {
    const updatedState = initializedState(spec) as Partial<InnerSliderState>
    const mergedSpec = { ...spec, ...updatedState, slideIndex: updatedState.currentSlide }
    const targetLeft = getTrackLeft(mergedSpec)
    const trackStyle = getTrackCSS({ ...mergedSpec, left: targetLeft })
    if (setTrackStyle) {
      updatedState.trackStyle = trackStyle
    }
    setState(updatedState, callback)
  }

  const imageClickHandlers = new WeakMap<HTMLImageElement, HTMLImageElement['onclick']>()

  const checkImagesLoad = () => {
    const listNode = listRef.value
    if (!listNode || typeof document === 'undefined') {
      return
    }
    const images = listNode.querySelectorAll('.slick-slide img') || []
    const imagesCount = images.length
    let loadedCount = 0
    Array.prototype.forEach.call(images, (image: HTMLImageElement) => {
      const handler = () => {
        loadedCount += 1
        if (loadedCount >= imagesCount) {
          onWindowResized()
        }
      }
      // Runs after every change of the props, so skip an image that still has our handler
      if (!image.onclick) {
        image.onclick = () => image.parentElement?.focus()
        imageClickHandlers.set(image, image.onclick)
      }
      else if (image.onclick !== imageClickHandlers.get(image)) {
        const prevClickHandler = image.onclick
        image.onclick = (e) => {
        // @ts-expect-error this error
          prevClickHandler(e)
          image.parentElement?.focus()
        }
        imageClickHandlers.set(image, image.onclick)
      }
      if (!image.onload) {
        if (mergedProps.value.lazyLoad) {
          image.onload = () => {
            adaptHeight()
            callbackTimers.push(
              setTimeout(onWindowResized, mergedProps.value.speed),
            )
          }
        }
        else {
          image.onload = handler
          image.onerror = () => {
            handler()
            mergedProps.value.onLazyLoadError?.()
          }
        }
      }
    })
  }

  const progressiveLazyLoad = () => {
    const slidesToLoad: number[] = []
    const spec = getSpec()
    for (
      let index = state.currentSlide;
      index < state.slideCount + getPostClones(spec);
      index += 1
    ) {
      if (!state.lazyLoadedList.includes(index)) {
        slidesToLoad.push(index)
        break
      }
    }
    for (
      let index = state.currentSlide - 1;
      index >= -getPreClones(spec);
      index -= 1
    ) {
      if (!state.lazyLoadedList.includes(index)) {
        slidesToLoad.push(index)
        break
      }
    }
    if (slidesToLoad.length > 0) {
      setState({
        lazyLoadedList: state.lazyLoadedList.concat(slidesToLoad),
      })
      mergedProps.value.onLazyLoad?.(slidesToLoad)
    }
    else if (lazyLoadTimer) {
      clearInterval(lazyLoadTimer)
      lazyLoadTimer = null
    }
  }

  const resolveInnerSlider = (nav: any): InnerSliderRef | null => {
    if (!nav) {
      return null
    }
    if (typeof nav.slideHandler === 'function') {
      return nav as InnerSliderRef
    }
    if (nav.innerSlider) {
      const inner = nav.innerSlider
      if (inner && typeof inner === 'object' && 'value' in inner) {
        return inner.value ?? null
      }
      return inner as InnerSliderRef
    }
    return null
  }

  const slideHandler = (index: number, dontAnimate = false) => {
    const { asNavFor, beforeChange, onLazyLoad, speed, afterChange } = mergedProps.value
    const currentSlide = state.currentSlide
    const { state: newState, nextState } = slideHandlerUtil({
      index,
      ...mergedProps.value,
      ...state,
      trackRef: trackRef.value,
      useCSS: mergedProps.value.useCSS && !dontAnimate,
    })
    if (!newState) {
      return
    }
    beforeChange?.(currentSlide, (newState as any).currentSlide)
    const slidesToLoad = (newState as any).lazyLoadedList?.filter(
      (value: number) => !state.lazyLoadedList.includes(value),
    ) ?? []
    if (onLazyLoad && slidesToLoad.length > 0) {
      onLazyLoad(slidesToLoad)
    }
    if (!mergedProps.value.waitForAnimate && animationEndCallback) {
      clearTimeout(animationEndCallback)
      animationEndCallback = null
      afterChange?.(currentSlide)
    }
    setState(newState as Partial<InnerSliderState>, () => {
      const navTarget = resolveInnerSlider(asNavFor)
      if (navTarget && asNavForIndex !== index) {
        asNavForIndex = index
        navTarget.slideHandler(index)
      }
      if (!nextState) {
        return
      }
      animationEndCallback = setTimeout(() => {
        const { animating, ...firstBatch } = nextState as Record<string, any>
        setState(firstBatch, () => {
          callbackTimers.push(setTimeout(() => setState({ animating }), 10))
          afterChange?.((newState as any).currentSlide)
          animationEndCallback = null
        })
      }, speed)
    })
  }

  const changeSlide = (options: any, dontAnimate = false) => {
    const targetSlide = changeSlideUtil(getSpec(), options)
    if (targetSlide !== 0 && !targetSlide) {
      return
    }
    if (dontAnimate === true) {
      slideHandler(targetSlide, dontAnimate)
    }
    else {
      slideHandler(targetSlide)
    }
    if (mergedProps.value.autoplay) {
      autoPlay('update')
    }
    if (mergedProps.value.focusOnSelect && listRef.value) {
      const nodes = listRef.value.querySelectorAll('.slick-current')
      const target = nodes?.[0] as HTMLElement | undefined
      target?.focus()
    }
  }

  const clickHandler = (e: MouseEvent) => {
    if (clickable === false) {
      e.stopPropagation()
      e.preventDefault()
    }
    clickable = true
  }

  const keyHandler = (e: KeyboardEvent) => {
    const dir = keyHandlerUtil(e, mergedProps.value.accessibility, mergedProps.value.rtl)
    if (dir !== '') {
      changeSlide({ message: dir })
    }
  }

  const selectHandler = (options: any) => {
    // The click that ends a drag comes here before `clickHandler`
    if (clickable) {
      changeSlide(options)
    }
  }

  const disableBodyScroll = () => {
    if (typeof window === 'undefined') {
      return
    }
    const preventDefault = (event: Event) => {
      event.preventDefault()
    }
    window.ontouchmove = preventDefault
  }

  const enableBodyScroll = () => {
    if (typeof window === 'undefined') {
      return
    }
    window.ontouchmove = null
  }

  const swipeStart = (e: MouseEvent | TouchEvent) => {
    if (mergedProps.value.verticalSwiping) {
      disableBodyScroll()
    }
    const swipeState = swipeStartUtil(
      e,
      mergedProps.value.swipe,
      mergedProps.value.draggable,
    )
    if (swipeState !== '') {
      setState(swipeState)
    }
  }

  const swipeMove = (e: MouseEvent | TouchEvent) => {
    const swipeState = swipeMoveUtil(e, {
      ...mergedProps.value,
      ...state,
      trackRef: trackRef.value,
      listRef: listRef.value,
      slideIndex: state.currentSlide,
    })
    if (!swipeState) {
      return
    }
    if (swipeState.swiping) {
      clickable = false
    }
    setState(swipeState)
  }

  const swipeEnd = (e: MouseEvent | TouchEvent) => {
    const swipeState = swipeEndUtil(e, {
      ...mergedProps.value,
      ...state,
      trackRef: trackRef.value,
      listRef: listRef.value,
      slideIndex: state.currentSlide,
    })
    if (!swipeState) {
      return
    }
    const triggerSlideHandler = (swipeState as any).triggerSlideHandler
    delete (swipeState as any).triggerSlideHandler
    setState(swipeState)
    if (triggerSlideHandler === undefined) {
      return
    }
    slideHandler(triggerSlideHandler)
    if (mergedProps.value.verticalSwiping) {
      enableBodyScroll()
    }
  }

  const touchEnd = (e: TouchEvent) => {
    swipeEnd(e)
    clickable = true
  }

  const slickPrev = () => {
    callbackTimers.push(setTimeout(() => changeSlide({ message: 'previous' }), 0))
  }

  const slickNext = () => {
    callbackTimers.push(setTimeout(() => changeSlide({ message: 'next' }), 0))
  }

  const slickGoTo = (slide: number, dontAnimate = false) => {
    const target = Number(slide)
    if (Number.isNaN(target)) {
      return
    }
    callbackTimers.push(
      setTimeout(
        () => changeSlide(
          {
            message: 'index',
            index: target,
            currentSlide: state.currentSlide,
          },
          dontAnimate,
        ),
        0,
      ),
    )
  }

  const play = () => {
    let nextIndex = 0
    if (mergedProps.value.rtl) {
      nextIndex = state.currentSlide - mergedProps.value.slidesToScroll
    }
    else if (canGoNext({ ...mergedProps.value, ...state })) {
      nextIndex = state.currentSlide + mergedProps.value.slidesToScroll
    }
    else {
      return false
    }
    slideHandler(nextIndex)
    return true
  }

  function autoPlay(playType: AutoPlayType) {
    if (autoplayTimer) {
      clearInterval(autoplayTimer)
    }
    const autoplaying = state.autoplaying
    if (playType === 'update') {
      if (
        autoplaying === 'hovered'
        || autoplaying === 'focused'
        || autoplaying === 'paused'
      ) {
        return
      }
    }
    else if (playType === 'leave') {
      if (autoplaying === 'paused' || autoplaying === 'focused') {
        return
      }
    }
    else if (playType === 'blur') {
      if (autoplaying === 'paused' || autoplaying === 'hovered') {
        return
      }
    }
    autoplayTimer = setInterval(play, mergedProps.value.autoplaySpeed + 50)
    setState({ autoplaying: 'playing' })
  }

  const pause = (pauseType: PauseType) => {
    if (autoplayTimer) {
      clearInterval(autoplayTimer)
      autoplayTimer = null
    }
    const autoplaying = state.autoplaying
    if (pauseType === 'paused') {
      setState({ autoplaying: 'paused' })
    }
    else if (pauseType === 'focused') {
      if (autoplaying === 'hovered' || autoplaying === 'playing') {
        setState({ autoplaying: 'focused' })
      }
    }
    else if (autoplaying === 'playing') {
      setState({ autoplaying: 'hovered' })
    }
  }

  const onDotsOver = () => mergedProps.value.autoplay && pause('hovered')
  const onDotsLeave = () => mergedProps.value.autoplay
    && state.autoplaying === 'hovered'
    && autoPlay('leave')
  const onTrackOver = () => mergedProps.value.autoplay && pause('hovered')
  const onTrackLeave = () => mergedProps.value.autoplay
    && state.autoplaying === 'hovered'
    && autoPlay('leave')
  const onSlideFocus = () => mergedProps.value.autoplay && pause('focused')
  const onSlideBlur = () => mergedProps.value.autoplay
    && state.autoplaying === 'focused'
    && autoPlay('blur')

  function onWindowResized(setTrackStyle?: boolean) {
    if (debouncedResize?.cancel) {
      debouncedResize.cancel()
    }
    debouncedResize = debounce(() => resizeWindow(setTrackStyle), 50)
    debouncedResize()
  }

  function resizeWindow(setTrackStyle = true) {
    const isTrackMounted = Boolean(trackRef.value)
    if (!isTrackMounted) {
      return
    }
    const spec = getSpec()
    updateState(spec, setTrackStyle, () => {
      if (mergedProps.value.autoplay) {
        autoPlay('update')
      }
      else {
        pause('paused')
      }
    })
    setState({ animating: false })
    if (animationEndCallback) {
      clearTimeout(animationEndCallback)
      animationEndCallback = null
    }
  }

  const didPropsChange = (
    prevProps: SlickProps,
    nextProps: SlickProps,
    prevChildren: number,
    nextChildren: number,
  ) => {
    let setTrackStyle = false
    for (const key of Object.keys(nextProps)) {
      if (!Object.prototype.hasOwnProperty.call(prevProps, key)) {
        setTrackStyle = true
        break
      }
      const prevValue = (prevProps as any)[key]
      if (
        typeof prevValue === 'object'
        || typeof prevValue === 'function'
        || Number.isNaN(prevValue)
      ) {
        continue
      }
      if (prevValue !== (nextProps as any)[key]) {
        setTrackStyle = true
        break
      }
    }
    return setTrackStyle || prevChildren !== nextChildren
  }

  onMounted(() => {
    mergedProps.value.onInit?.()
    if (mergedProps.value.lazyLoad) {
      const slidesToLoad = getOnDemandLazySlides(getSpec())
      if (slidesToLoad.length > 0) {
        setState({
          lazyLoadedList: state.lazyLoadedList.concat(slidesToLoad),
        })
        mergedProps.value.onLazyLoad?.(slidesToLoad)
      }
    }
    updateState(getSpec(), true, () => {
      adaptHeight()
      if (mergedProps.value.autoplay) {
        autoPlay('playing')
      }
    })
    if (mergedProps.value.lazyLoad === 'progressive') {
      lazyLoadTimer = setInterval(progressiveLazyLoad, 1000)
    }
    if (typeof ResizeObserver !== 'undefined' && listRef.value) {
      ro = new ResizeObserver(() => {
        if (state.animating) {
          onWindowResized(false)
          callbackTimers.push(
            setTimeout(() => onWindowResized(), mergedProps.value.speed),
          )
        }
        else {
          onWindowResized()
        }
      })
      ro.observe(listRef.value)
    }
    if (typeof document !== 'undefined') {
      const slides = document.querySelectorAll('.slick-slide')
      Array.prototype.forEach.call(slides, (slide: HTMLElement) => {
        slide.onfocus = mergedProps.value.pauseOnFocus ? onSlideFocus : null
        slide.onblur = mergedProps.value.pauseOnFocus ? onSlideBlur : null
      })
    }
    if (typeof window !== 'undefined') {
      if (window.addEventListener) {
        window.addEventListener('resize', onWindowResized as any)
      }
      else if ((window as any).attachEvent) {
        (window as any).attachEvent('onresize', onWindowResized)
      }
    }
  })

  const handlePropsOrChildrenChange = (
    prevProps: SlickProps,
    nextProps: SlickProps,
    prevCount: number,
    nextCount: number,
  ) => {
    checkImagesLoad()
    mergedProps.value.onReInit?.()
    if (mergedProps.value.lazyLoad) {
      const slidesToLoad = getOnDemandLazySlides(getSpec())
      if (slidesToLoad.length > 0) {
        setState({
          lazyLoadedList: state.lazyLoadedList.concat(slidesToLoad),
        })
        mergedProps.value.onLazyLoad?.(slidesToLoad)
      }
    }
    adaptHeight()
    const setTrackStyle = didPropsChange(
      prevProps,
      nextProps,
      prevCount,
      nextCount,
    )
    if (setTrackStyle) {
      updateState(getSpec(), setTrackStyle, () => {
        if (state.currentSlide >= getSlides().length) {
          changeSlide({
            message: 'index',
            index: getSlides().length - mergedProps.value.slidesToShow,
            currentSlide: state.currentSlide,
          })
        }
        if (
          prevProps.autoplay !== mergedProps.value.autoplay
          || prevProps.autoplaySpeed !== mergedProps.value.autoplaySpeed
        ) {
          if (!prevProps.autoplay && mergedProps.value.autoplay) {
            autoPlay('playing')
          }
          else if (mergedProps.value.autoplay) {
            autoPlay('update')
          }
          else {
            pause('paused')
          }
        }
      })
    }
  }

  // The slides are a new list whenever `Slider` renders, as their content may have changed
  watch([mergedProps, getSlides] as const, ([nextProps, slides], [prevProps, prevSlides]) => {
    handlePropsOrChildrenChange(prevProps, nextProps, prevSlides.length, slides.length)
  }, { flush: 'post' })

  onBeforeUnmount(() => {
    if (animationEndCallback) {
      clearTimeout(animationEndCallback)
    }
    if (lazyLoadTimer) {
      clearInterval(lazyLoadTimer)
    }
    if (callbackTimers.length) {
      callbackTimers.forEach(timer => clearTimeout(timer))
      callbackTimers.length = 0
    }
    if (typeof window !== 'undefined') {
      if (window.removeEventListener) {
        window.removeEventListener('resize', onWindowResized as any)
      }
      else if ((window as any).detachEvent) {
        (window as any).detachEvent('onresize', onWindowResized)
      }
    }
    if (autoplayTimer) {
      clearInterval(autoplayTimer)
    }
    ro?.disconnect()
  })

  // What the slides read may have changed before the user calls a method, so the render that
  // follows has to reach their contents
  let contentVersion = 0
  const withContent = <T extends (...args: any[]) => any>(method: T) => ((...args) => {
    contentVersion += 1
    return method(...args)
  }) as T

  const exposed: InnerSliderRef = {
    slickPrev: withContent(slickPrev),
    slickNext: withContent(slickNext),
    slickGoTo: withContent(slickGoTo),
    autoPlay: withContent(autoPlay),
    pause: withContent(pause),
    play: withContent(play),
    // Also called by the slider that has this one as `asNavFor`
    slideHandler,
    changeSlide: withContent(changeSlide),
  }

  return {
    listRef,
    trackRef,
    state,
    exposed,
    getContentVersion: () => {
      // `pause` and `autoPlay` change nothing else that `InnerSlider` renders
      void state.autoplaying
      return contentVersion
    },
    changeSlide,
    selectHandler,
    clickHandler,
    keyHandler,
    swipeStart,
    swipeMove,
    swipeEnd,
    touchEnd,
    onDotsOver,
    onDotsLeave,
    onTrackOver,
    onTrackLeave,
  }
}
