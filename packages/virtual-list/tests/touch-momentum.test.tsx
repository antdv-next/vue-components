import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'
import useMobileTouchMove from '../src/hooks/useMobileTouchMove'

// react-component/virtual-list#409
describe('touch momentum', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  function setupProbe() {
    const callback = vi.fn(() => true)
    const wrapper = mount(defineComponent({
      setup() {
        const listRef = ref<HTMLDivElement | null>(null)
        useMobileTouchMove(ref(true), listRef, callback)
        return () => <div ref={listRef}><div class="item" /></div>
      },
    }), { attachTo: document.body })
    return { wrapper, callback, item: wrapper.find('.item').element }
  }

  function dispatchTouch(element: Element, type: string, pageY: number) {
    const event = new Event(type, { bubbles: true, cancelable: true })
    const ended = type === 'touchend' || type === 'touchcancel'
    Object.defineProperty(event, 'touches', { value: ended ? [] : [{ pageX: 0, pageY }] })
    element.dispatchEvent(event)
  }

  it('keeps easing after release until another finger touches the list', async () => {
    const { wrapper, callback, item } = setupProbe()
    await wrapper.vm.$nextTick()
    dispatchTouch(item, 'touchstart', 200)
    dispatchTouch(item, 'touchmove', 100)
    dispatchTouch(item, 'touchend', 100)
    vi.advanceTimersByTime(32)
    expect(callback.mock.calls.length).toBeGreaterThan(1)

    dispatchTouch(item, 'touchstart', 100)
    callback.mockClear()
    vi.advanceTimersByTime(160)
    expect(callback).not.toHaveBeenCalled()
    dispatchTouch(item, 'touchmove', 90)
    expect(callback).toHaveBeenCalledWith(false, 10, false, expect.anything())
    wrapper.unmount()
  })

  it('stops easing when the browser cancels the gesture', async () => {
    const { wrapper, callback, item } = setupProbe()
    await wrapper.vm.$nextTick()
    dispatchTouch(item, 'touchstart', 200)
    dispatchTouch(item, 'touchmove', 100)
    dispatchTouch(item, 'touchcancel', 100)
    vi.advanceTimersByTime(160)
    expect(callback).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
})
