import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import VirtualList from '../src/List'

const data = Array.from({ length: 100 }).map((_, id) => ({ id }))

// react-component/virtual-list#414
describe('virtual list scrollWidth removed', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it.each([
    ['undefined', undefined, 'ltr', 123],
    ['0', 0, 'ltr', 123],
    ['undefined in RTL', undefined, 'rtl', -123],
  ])('resets the offset and reports it when scrollWidth becomes %s', async (_, scrollWidth, direction, x) => {
    const onVirtualScroll = vi.fn()
    const wrapper = mount(VirtualList as any, {
      props: { data, height: 100, itemHeight: 20, itemKey: 'id', scrollWidth: 1000, direction, onVirtualScroll },
      slots: { default: ({ item }: any) => h('div', item.id) },
    })
    await nextTick()

    wrapper.find('.vc-virtual-list-holder').element.dispatchEvent(
      new WheelEvent('wheel', { deltaX: x, bubbles: true, cancelable: true }),
    )
    vi.runAllTimers()
    await nextTick()
    expect((wrapper.vm as any).getScrollInfo().x).toBe(x)
    expect(onVirtualScroll).toHaveBeenLastCalledWith({ x, y: 0 })
    onVirtualScroll.mockClear()

    await wrapper.setProps({ scrollWidth })
    expect((wrapper.vm as any).getScrollInfo().x).toBeCloseTo(0)
    expect(onVirtualScroll).toHaveBeenCalledTimes(1)
    expect(onVirtualScroll.mock.calls[0][0].x).toBeCloseTo(0)
    wrapper.unmount()
  })
})
