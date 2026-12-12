import type { CSSProperties, SlotsType } from 'vue'
import type { PortalRef } from './Portal'
import { defineComponent, onBeforeUnmount, onMounted, onUpdated, shallowRef, toRaw } from 'vue'
import canUseDom from './Dom/canUseDom'
import ScrollLocker from './Dom/scrollLocker'
import Portal from './Portal'
import raf from './raf'
import setStyle from './setStyle'

// import raf from './raf';

let openCount = 0
const supportDom = canUseDom()

/**
 * @private
 */
export function getOpenCount() {
  return process.env.NODE_ENV === 'test' ? openCount : 0
}

// https://github.com/ant-design/ant-design/issues/19340
// https://github.com/ant-design/ant-design/issues/19332
let cacheOverflow: CSSProperties = {}

function getParent(getContainer: GetContainer) {
  if (!supportDom)
    return null

  if (getContainer) {
    if (typeof getContainer === 'string')
      return document.querySelectorAll(getContainer)[0]

    if (typeof getContainer === 'function')
      return getContainer()

    if (
      typeof getContainer === 'object'
      && getContainer instanceof window.HTMLElement
    ) {
      return getContainer
    }
  }
  return document.body
}

export type GetContainer = string | HTMLElement | (() => HTMLElement)

export type DefaultSlotInfo = SlotsType<{
  default: {
    getOpenCount: () => number
    getContainer: () => HTMLElement
    switchScrollingEffect: () => void
    scrollLocker: ScrollLocker
  }
}>

export interface PortalWrapperProps {
  visible?: boolean
  getContainer?: GetContainer
  wrapperClassName?: string
  forceRender?: boolean
}
interface PortalWrapperEmits {
  [key: string]: any
}

const PortalWrapper = defineComponent<PortalWrapperProps, PortalWrapperEmits, string, DefaultSlotInfo>((props, ctx) => {
  const container = shallowRef<HTMLElement>()
  const componentRef = shallowRef<PortalRef>()
  const rafId = shallowRef<number>()
  const scrollLocker = shallowRef<ScrollLocker>()

  const removeCurrentContainer = () => {
    // Portal will remove from `parentNode`.
    // Let's handle this again to avoid refactor issue.
    container.value?.parentNode?.removeChild(container.value)
  }

  // Whether this instance is part of `openCount`. Counting the current state instead of
  // the `visible` edges keeps the count balanced when the container changes while open.
  let counted = false
  const syncOpenCount = (visible = props.visible) => {
    const nextCounted = supportDom && !!visible && getParent(props.getContainer!) === document.body
    if (nextCounted !== counted) {
      openCount += nextCounted ? 1 : -1
      counted = nextCounted
    }
  }

  let prevGetContainer = props.getContainer
  const moveToContainer = () => {
    if (props.getContainer === prevGetContainer) {
      return
    }
    prevGetContainer = props.getContainer

    // An inline getter is a new function on every render, only a new parent matters
    const parent = getParent(props.getContainer!) as HTMLElement | null
    if (!parent) {
      return
    }
    if (container.value && container.value.parentNode !== parent) {
      parent.appendChild(container.value)
    }
    if (scrollLocker.value && scrollLocker.value.getContainer() !== parent) {
      scrollLocker.value.reLock({ container: parent })
    }
  }

  const attachToParent = (force = false) => {
    if (force || (container.value && !container.value.parentNode)) {
      const parent = getParent(props.getContainer!)
      if (parent) {
        parent.appendChild(container.value!)
        return true
      }

      return false
    }

    return true
  }
  // Swap only the classes this component applied, others may have added their own
  let appliedClassNames: string[] = []
  const setWrapperClassName = () => {
    if (!container.value) {
      return
    }
    const classNames = (props.wrapperClassName || '').split(/\s+/).filter(Boolean)
    if (classNames.join(' ') !== appliedClassNames.join(' ')) {
      container.value.classList.remove(...appliedClassNames)
      container.value.classList.add(...classNames)
      appliedClassNames = classNames
    }
  }

  const getContainer = () => {
    if (!supportDom)
      return null

    if (!container.value) {
      container.value = document.createElement('div')
      attachToParent(true)
    }
    setWrapperClassName()
    return container.value
  }

  onMounted(() => {
    scrollLocker.value = new ScrollLocker({
      container: getParent(props.getContainer!) as HTMLElement,
    })
    syncOpenCount()
    if (!attachToParent()) {
      rafId.value = raf(() => {
        // 对组件执行强制更新 forceUpdate,准备采用改变key的方式来实现
      })
    }
  })

  onUpdated(() => {
    moveToContainer()
    syncOpenCount()
    setWrapperClassName()
    attachToParent()
  })

  onBeforeUnmount(() => {
    syncOpenCount(false)
    removeCurrentContainer()
    raf.cancel(rafId.value!)
  })

  /**
   * Enhance ./switchScrollingEffect
   * 1. Simulate document body scroll bar with
   * 2. Record body has overflow style and recover when all of PortalWrapper invisible
   * 3. Disable body scroll when PortalWrapper has open
   *
   * @memberof PortalWrapper
   */
  const switchScrollingEffect = () => {
    if (openCount === 1 && !Object.keys(cacheOverflow).length) {
      switchScrollingEffect()
      // Must be set after switchScrollingEffect
      cacheOverflow = setStyle({
        overflow: 'hidden',
        overflowX: 'hidden',
        overflowY: 'hidden',
      })
    }
    else if (!openCount) {
      setStyle(cacheOverflow)
      cacheOverflow = {}
      switchScrollingEffect()
    }
  }
  return () => {
    const { forceRender, visible } = toRaw(props)
    let portal = null
    const childProps = {
      getOpenCount,
      getContainer,
      switchScrollingEffect,
      scrollLocker: scrollLocker.value,
    }
    if (forceRender || visible || componentRef.value) {
      portal = (
        <Portal getContainer={getContainer as any} ref={componentRef}>
          {ctx?.slots?.default(childProps as any)}
        </Portal>
      )
    }
    return portal
  }
  // TODO
})

export default PortalWrapper
