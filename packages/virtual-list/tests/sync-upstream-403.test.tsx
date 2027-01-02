import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, shallowRef } from 'vue'
import useScrollTo from '../src/hooks/useScrollTo'
import VirtualList from '../src/List'
import CacheMap from '../src/utils/CacheMap'

const data = Array.from({ length: 100 }).map((_, id) => ({ id }))

// react-component/virtual-list#403
describe('scroll request without a holder', () => {
  it.each([{ index: 30 }, { key: 30 }])('discards the request instead of retrying forever (%o)', async (target) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const holder = document.createElement('div')
    Object.defineProperty(holder, 'clientHeight', { value: 100 })
    const containerRef = shallowRef<HTMLDivElement | null>(null)
    const syncScrollTop = vi.fn()

    const scope = effectScope()
    const [scrollTo] = scope.run(() => useScrollTo(
      containerRef as any,
      shallowRef(data),
      new CacheMap(),
      shallowRef(20),
      item => item.id,
      (() => ({ top: 0, bottom: 0 })) as any,
      () => {},
      syncScrollTop,
      () => {},
    ))!

    scrollTo({ ...target, align: 'top' })
    await nextTick()
    // Vue reports "Maximum recursive updates exceeded" in development, and hangs in production
    expect(warn).not.toHaveBeenCalled()

    containerRef.value = holder
    await nextTick()
    expect(syncScrollTop).not.toHaveBeenCalled()

    scrollTo({ index: 10, align: 'top' })
    await nextTick()
    expect(syncScrollTop).toHaveBeenLastCalledWith(200)

    scope.stop()
    warn.mockRestore()
  })
})

describe('optional scrollbar timer', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('hides three seconds after the last scroll and shows again on the next one', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100)
    vi.useFakeTimers()

    const wrapper = mount(VirtualList as any, {
      props: { data, height: 100, itemHeight: 20, itemKey: 'id' },
      slots: { default: ({ item }: any) => item.id },
    })
    await nextTick()
    const holder = wrapper.find('.vc-virtual-list-holder')
    const isVisible = () => wrapper.find('.vc-virtual-list-scrollbar').classes('vc-virtual-list-scrollbar-visible')
    const scrollTo = async (scrollTop: number) => {
      holder.element.scrollTop = scrollTop
      await holder.trigger('scroll')
      await nextTick()
    }
    const wait = async (ms: number) => {
      vi.advanceTimersByTime(ms)
      await nextTick()
    }

    await scrollTo(100)
    await wait(2000)
    await scrollTo(200)
    await wait(2999)
    expect(isVisible()).toBe(true)
    await wait(1)
    expect(isVisible()).toBe(false)

    await scrollTo(300)
    expect(isVisible()).toBe(true)
    await wait(3000)
    expect(isVisible()).toBe(false)
    wrapper.unmount()
  })
})
