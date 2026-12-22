import type { VNode } from 'vue'
import type { TrackProps } from './interface'
import { clsx } from '@v-c/util'
import { getStylePxValue } from '@v-c/util/dist/props-util'
import { cloneVNode, defineComponent, isVNode } from 'vue'
import {
  getPostClones,
  getPreClones,
  lazyEndIndex,
  lazyStartIndex,
} from './utils/innerSliderUtils'

function getSlideClasses(spec: TrackProps & { index: number }) {
  let slickActive = false
  let slickCenter = false
  let slickCloned = false
  let index = spec.index

  if (spec.rtl) {
    index = spec.slideCount - 1 - index
  }

  slickCloned = index < 0 || index >= spec.slideCount

  if (spec.centerMode) {
    const centerOffset = Math.floor(spec.slidesToShow / 2)
    slickCenter = (index - spec.currentSlide) % spec.slideCount === 0
    if (
      index > spec.currentSlide - centerOffset - 1
      && index <= spec.currentSlide + centerOffset
    ) {
      slickActive = true
    }
  }
  else {
    slickActive
      = spec.currentSlide <= index
        && index < spec.currentSlide + spec.slidesToShow
  }

  let focusedSlide = 0
  if (spec.targetSlide < 0) {
    focusedSlide = spec.targetSlide + spec.slideCount
  }
  else if (spec.targetSlide >= spec.slideCount) {
    focusedSlide = spec.targetSlide - spec.slideCount
  }
  else {
    focusedSlide = spec.targetSlide
  }
  const slickCurrent = index === focusedSlide
  return {
    'slick-slide': true,
    'slick-active': slickActive,
    'slick-center': slickCenter,
    'slick-cloned': slickCloned,
    'slick-current': slickCurrent,
  }
}

function getSlideStyle(spec: TrackProps & { index: number }) {
  const style: Record<string, any> = {}

  if (spec.variableWidth === undefined || spec.variableWidth === false) {
    style.width = getStylePxValue(spec.slideWidth)
  }

  if (spec.fade) {
    style.position = 'relative'
    if (spec.vertical && spec.slideHeight) {
      style.top = getStylePxValue(-spec.index * parseInt(String(spec.slideHeight), 10))
    }
    else if (spec.slideWidth) {
      style.left = getStylePxValue(-spec.index * parseInt(String(spec.slideWidth), 10))
    }
    style.opacity = spec.currentSlide === spec.index ? 1 : 0
    style.zIndex = spec.currentSlide === spec.index ? 999 : 998
    if (spec.useCSS) {
      style.transition = `opacity ${spec.speed}ms ${spec.cssEase}, visibility ${spec.speed}ms ${spec.cssEase}`
    }
  }

  return style
}

function getKey(child: any, fallbackKey: number) {
  const childKey = child?.key ?? 'slick'
  return `${childKey}-${fallbackKey}`
}

function normalizeStyle(style: any) {
  if (!style) {
    return {}
  }
  if (Array.isArray(style)) {
    return Object.assign({}, ...style)
  }
  if (typeof style === 'object') {
    return style
  }
  return {}
}

// Vue writes the mounted nodes back into `children`, so the copies of a slide can't share
// them: an update would only reach the copy that was mounted last.
function cloneChildren(children: any): any {
  if (!Array.isArray(children)) {
    return children
  }
  return children.map((child) => {
    if (!isVNode(child)) {
      return cloneChildren(child)
    }
    const cloned = cloneSlide(child)
    // Otherwise the ref would end up with the hidden copy. A function ref is called with
    // each element, it may be what fills them.
    if (typeof cloned.ref?.r !== 'function') {
      cloned.ref = null
    }
    return cloned
  })
}

function cloneSlide(slide: VNode, props?: Record<string, any>) {
  const cloned: any = cloneVNode(slide, props)
  // In an app created with `createSSRApp` a component vnode that has an `el` adopts that
  // node, so the copy of a mounted slide would stay empty.
  if (cloned.component) {
    cloned.el = null
    cloned.component = null
  }
  cloned.children = cloneChildren(cloned.children)
  // These still point to the nodes of the original
  cloned.dynamicChildren = null
  return cloned
}

// Passed as a prop, so a slide that only moves or changes its state leaves what is mounted
// here alone.
const SlideContent = defineComponent<{ content?: any, version?: string }>({
  name: 'SlideContent',
  props: ['content', 'version'] as any,
  inheritAttrs: false,
  setup: props => () => props.content,
})

interface RenderedContent {
  source: VNode
  content: any
}

function renderSlides(
  spec: TrackProps,
  prevContents: Map<PropertyKey, RenderedContent>,
  contentVersion: string,
) {
  let key = 0
  const contents = new Map<PropertyKey, RenderedContent>()

  const renderSlide = (source: any, props: Record<string, any>, isCopy = false) => {
    const { type, children } = source
    if (typeof type !== 'string' || !Array.isArray(children) || children.length !== 1) {
      return isCopy ? cloneSlide(source, props) : cloneVNode(source, props)
    }

    // A copy that is no longer rendered is dropped, its nodes can't be mounted twice
    let rendered = prevContents.get(props.key)
    if (rendered?.source !== source) {
      rendered = { source, content: (isCopy ? cloneChildren(children) : children)[0] }
    }
    contents.set(props.key, rendered!)

    const slide: any = cloneVNode(source, props)
    slide.children = [<SlideContent content={rendered!.content} version={contentVersion} />]
    slide.dynamicChildren = null
    return slide
  }

  const slides: any[] = []
  const preCloneSlides: any[] = []
  const postCloneSlides: any[] = []
  const childrenCount = Array.isArray(spec.children) ? spec.children.length : 0
  const startIndex = lazyStartIndex(spec)
  const endIndex = lazyEndIndex(spec)
  const children = Array.isArray(spec.children) ? spec.children : []

  children.forEach((elem, index) => {
    let child: any
    const childOnClickOptions = {
      message: 'children',
      index,
      slidesToScroll: spec.slidesToScroll,
      currentSlide: spec.currentSlide,
    }

    if (
      !spec.lazyLoad
      || (spec.lazyLoad && spec.lazyLoadedList.includes(index))
    ) {
      child = elem
    }
    else {
      child = <div />
    }
    const childStyle = getSlideStyle({ ...spec, index })
    const childProps = isVNode(child) ? child.props ?? {} : {}
    const slideClass = childProps?.class ?? ''
    const slideClasses = getSlideClasses({ ...spec, index })
    const clickHandler = (e: MouseEvent) => {
      childProps?.onClick?.(e)
      if (spec.focusOnSelect) {
        spec.focusOnSelect(childOnClickOptions)
      }
    }
    slides.push(
      renderSlide(child, {
        'key': `original${getKey(child, index)}`,
        'data-index': index,
        'class': clsx(slideClasses, slideClass),
        'tabindex': -1,
        'aria-hidden': !slideClasses['slick-active'],
        'style': {
          outline: 'none',
          ...normalizeStyle(childProps?.style),
          ...childStyle,
        },
        'onClick': clickHandler,
      }),
    )

    if (
      spec.infinite
      && childrenCount > 1
      && spec.fade === false
      && !spec.unslick
    ) {
      const preCloneNo = childrenCount - index
      if (preCloneNo <= getPreClones(spec)) {
        key = -preCloneNo
        if (key >= startIndex) {
          child = elem
        }
        const preSlideClasses = getSlideClasses({ ...spec, index: key })
        preCloneSlides.push(
          renderSlide(child, {
            'key': `precloned${getKey(child, key)}`,
            'data-index': key,
            'tabindex': -1,
            'class': clsx(preSlideClasses, slideClass),
            'aria-hidden': !preSlideClasses['slick-active'],
            'style': {
              ...normalizeStyle(childProps?.style),
              ...childStyle,
            },
            'onClick': clickHandler,
          }, true),
        )
      }
      if (index < getPostClones(spec)) {
        key = childrenCount + index
        if (key < endIndex) {
          child = elem
        }
        const postSlideClasses = getSlideClasses({ ...spec, index: key })
        postCloneSlides.push(
          renderSlide(child, {
            'key': `postcloned${getKey(child, key)}`,
            'data-index': key,
            'tabindex': -1,
            'class': clsx(postSlideClasses, slideClass),
            'aria-hidden': !postSlideClasses['slick-active'],
            'style': {
              ...normalizeStyle(childProps?.style),
              ...childStyle,
            },
            'onClick': clickHandler,
          }, true),
        )
      }
    }
  })

  const allSlides = preCloneSlides.concat(slides, postCloneSlides)
  return { slides: spec.rtl ? allSlides.reverse() : allSlides, contents }
}

const Track = defineComponent<TrackProps>((props) => {
  const setRef = (el: any) => {
    if (props.nodeRef) {
      props.nodeRef.value = el
    }
  }

  let contents = new Map<PropertyKey, RenderedContent>()
  let contentVersion = 0
  let isFirstRender = true
  let isContentChanged = false

  return () => {
    // An element that moved to another slide, or the copy of one that was removed, may call
    // a function ref with `null` after the remaining element has. Rendering the contents once
    // more after a change calls it again.
    if (isContentChanged) {
      contentVersion += 1
    }
    const rendered = renderSlides(props, contents, `${props.contentVersion}-${contentVersion}`)
    isContentChanged = !isFirstRender && (
      rendered.contents.size !== contents.size
      || [...rendered.contents].some(([key, { source }]) => contents.get(key)?.source !== source)
    )
    isFirstRender = false
    contents = rendered.contents
    return (
      <div
        ref={setRef}
        class="slick-track"
        style={props.trackStyle}
        onMouseenter={props.onMouseEnter}
        onMouseover={props.onMouseOver}
        onMouseleave={props.onMouseLeave}
      >
        {rendered.slides}
      </div>
    )
  }
})

export default Track
