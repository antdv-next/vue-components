import type { VNode } from 'vue'
import type { TrackProps } from '../interface'
import { cloneVNode, defineComponent, Fragment, h, isVNode, setBlockTracking } from 'vue'
import { getPostClones, getPreClones, lazyEndIndex, lazyStartIndex } from '../utils/innerSliderUtils'
import { getSlideClass, getSlideStyle, isSlideActive } from '../utils/slideUtils'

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
    slide.children = [h(SlideContent, { content: rendered!.content, version: contentVersion })]
    slide.dynamicChildren = null
    return slide
  }

  const slides: VNode[] = []
  const preCloneSlides: VNode[] = []
  const postCloneSlides: VNode[] = []
  const children = Array.isArray(spec.children) ? spec.children : []
  const childrenCount = children.length
  const startIndex = lazyStartIndex(spec)
  const endIndex = lazyEndIndex(spec)
  const hasCopies = spec.infinite && childrenCount > 1 && spec.fade === false && !spec.unslick

  children.forEach((elem, index) => {
    let child: any = !spec.lazyLoad || spec.lazyLoadedList.includes(index) ? elem : h('div')
    const childProps = isVNode(child) ? child.props ?? {} : {}
    const childStyle = normalizeStyle(childProps.style)
    const slideStyle = getSlideStyle(spec, index)
    const onClick = (e: MouseEvent) => {
      childProps.onClick?.(e)
      spec.focusOnSelect?.({
        message: 'children',
        index,
        slidesToScroll: spec.slidesToScroll,
        currentSlide: spec.currentSlide,
      })
    }
    const getProps = (name: string, position: number, style?: Record<string, any>) => ({
      'key': `${name}${getKey(child, position)}`,
      'data-index': position,
      'class': getSlideClass(spec, position, childProps.class ?? ''),
      'tabindex': -1,
      'aria-hidden': !isSlideActive(spec, position),
      'style': { ...style, ...childStyle, ...slideStyle },
      onClick,
    })

    slides.push(renderSlide(child, getProps('original', index, { outline: 'none' })))

    if (hasCopies) {
      const preCloneNo = childrenCount - index
      if (preCloneNo <= getPreClones(spec)) {
        if (-preCloneNo >= startIndex) {
          child = elem
        }
        preCloneSlides.push(renderSlide(child, getProps('precloned', -preCloneNo), true))
      }
      if (index < getPostClones(spec)) {
        const position = childrenCount + index
        if (position < endIndex) {
          child = elem
        }
        postCloneSlides.push(renderSlide(child, getProps('postcloned', position), true))
      }
    }
  })

  const allSlides = preCloneSlides.concat(slides, postCloneSlides)
  return { slides: spec.rtl ? allSlides.reverse() : allSlides, contents }
}

/**
 * Renders the vnodes in `children` as slides, with copies before and after them. In Vapor
 * the template does that, with the data of `useTrackSlides.vapor.ts`.
 */
export default function useTrackSlides(props: TrackProps) {
  let contents = new Map<PropertyKey, RenderedContent>()
  let contentVersion = 0
  let isFirstRender = true
  let isContentChanged = false

  const render = () => {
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
    return h(Fragment, rendered.slides)
  }

  return {
    slides: undefined,
    renderSlides: () => {
      // The template collects the vnodes that are created meanwhile, but renders other ones
      setBlockTracking(-1)
      try {
        return render()
      }
      finally {
        setBlockTracking(1)
      }
    },
  }
}
