import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import VirtualList from '../src/List'

const data = Array.from({ length: 100 }).map((_, id) => ({ id }))

// react-component/virtual-list#415
describe('virtual list scrollTo offset callback', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([
    ['index', { index: 30 }],
    ['key', { key: 30 }],
  ])('receives `auto` first when align is omitted for a %s target', async (_, target) => {
    const wrapper = mount(VirtualList as any, {
      props: { data, height: 100, itemHeight: 20, itemKey: 'id' },
      slots: { default: ({ item }: any) => h('div', item.id) },
    })
    await nextTick()

    const aligns: (string | undefined)[] = []
    ;(wrapper.vm as any).scrollTo({
      ...target,
      offset: ({ align }: { align: string }) => {
        aligns.push(align)
        return 0
      },
    })
    for (let i = 0; i < 10; i += 1) {
      await nextTick()
    }

    expect(aligns[0]).toBe('auto')
    expect(aligns).toContain('bottom')
    expect(wrapper.find('.vc-virtual-list-holder').element.scrollTop).toBe(520)
    wrapper.unmount()
  })
})
