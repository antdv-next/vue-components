// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'
import useFrameWheel from '../src/hooks/useFrameWheel'

// ref: react-component/virtual-list#401
describe('useFrameWheel queued scroll', () => {
  let frames: Map<number, FrameRequestCallback>
  let frameId: number

  beforeEach(() => {
    frames = new Map()
    frameId = 0
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      frameId += 1
      frames.set(frameId, cb)
      return frameId
    })
    vi.stubGlobal('cancelAnimationFrame', (id: number) => {
      frames.delete(id)
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  function flushFrames() {
    const pending = [...frames.values()]
    frames.clear()
    pending.forEach(cb => cb(0))
  }

  function setup(atBottom = false) {
    const onWheelDelta = vi.fn()
    let onWheel!: (e: WheelEvent) => void
    const wrapper = mount(defineComponent({
      setup() {
        ;[onWheel] = useFrameWheel(
          ref(true),
          ref(false),
          ref(atBottom),
          ref(false),
          ref(false),
          ref(false),
          onWheelDelta,
        )
        return () => null
      },
    }))
    return { wrapper, onWheelDelta, wheel: (e: WheelEvent) => onWheel(e) }
  }

  function wheelEvent(deltaY: number, handledByNested = false) {
    const event = new WheelEvent('wheel', { deltaY, cancelable: true })
    if (handledByNested)
      (event as WheelEvent & { _virtualHandled?: boolean })._virtualHandled = true
    return event
  }

  it('keeps a queued wheel scroll when a nested list handles the next event', () => {
    const { wrapper, onWheelDelta, wheel } = setup()

    wheel(wheelEvent(13))
    // The next wheel event happens inside a nested list, which already handled it
    wheel(wheelEvent(11, true))
    flushFrames()

    expect(onWheelDelta).toHaveBeenCalledTimes(1)
    expect(onWheelDelta).toHaveBeenLastCalledWith(13, false)

    wheel(wheelEvent(7))
    flushFrames()
    expect(onWheelDelta).toHaveBeenLastCalledWith(7, false)

    wrapper.unmount()
  })

  it('keeps a queued wheel scroll when the next event passes through at the edge', () => {
    const { wrapper, onWheelDelta, wheel } = setup(true)

    // Scrolling up is still handled at the bottom edge
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    wheel(wheelEvent(-13))
    // Wait for the scroll lock to be released before the edge check applies
    vi.advanceTimersByTime(60)
    // Scrolling down at the bottom edge is passed to the browser
    wheel(wheelEvent(5))
    flushFrames()

    expect(onWheelDelta).toHaveBeenCalledTimes(1)
    expect(onWheelDelta).toHaveBeenLastCalledWith(-13, false)

    vi.useRealTimers()
    wrapper.unmount()
  })

  it('still merges consecutive wheel events into one frame', () => {
    const { wrapper, onWheelDelta, wheel } = setup()

    wheel(wheelEvent(3))
    wheel(wheelEvent(4))
    flushFrames()

    expect(onWheelDelta).toHaveBeenCalledTimes(1)
    expect(onWheelDelta).toHaveBeenLastCalledWith(7, false)

    wrapper.unmount()
  })
})
