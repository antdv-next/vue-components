import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import VirtualList from '../src/List'

const data = Array.from({ length: 100 }).map((_, id) => ({ id }))

describe('virtual list updates', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('re-renders the rows when the default slot is replaced', async () => {
    const render = shallowRef((item: any) => h('div', `old-${item.id}`))
    const wrapper = mount(defineComponent(() => () => h(
      VirtualList as any,
      { data, height: 100, itemHeight: 20, itemKey: 'id' },
      { default: ({ item }: any) => render.value(item) },
    )))
    await nextTick()
    expect(wrapper.text()).toContain('old-0')

    // The slot of this parent closes over a plain variable
    let prefix = 'a'
    const tick = shallowRef(0)
    const closure = mount(defineComponent(() => () => {
      void tick.value
      const current = prefix
      return h(
        VirtualList as any,
        { data, height: 100, itemHeight: 20, itemKey: 'id' },
        { default: ({ item }: any) => h('div', `${current}-${item.id}`) },
      )
    }))
    await nextTick()
    expect(closure.text()).toContain('a-0')

    prefix = 'b'
    tick.value += 1
    await nextTick()
    expect(closure.text()).toContain('b-0')
    expect(closure.text()).not.toContain('a-0')
  })

  it('keeps the rendered rows while the slot and the visible range are unchanged', async () => {
    const slot = vi.fn(({ item }: any) => h('div', item.id))
    const wrapper = mount(VirtualList as any, {
      props: { data, height: 100, itemHeight: 20, itemKey: 'id' },
      slots: { default: slot },
    })
    await nextTick()
    await nextTick()
    slot.mockClear()

    // A scroll that stays within the first row only moves the offset
    ;(wrapper.vm as any).scrollTo({ top: 1 })
    await nextTick()
    expect(slot).not.toHaveBeenCalled()
  })

  it('follows showScrollBar changes', async () => {
    const wrapper = mount(VirtualList as any, {
      props: { data, height: 100, itemHeight: 20, itemKey: 'id', showScrollBar: true },
      slots: { default: ({ item }: any) => h('div', item.id) },
    })
    await nextTick()
    await nextTick()
    const visible = () => wrapper.find('.vc-virtual-list-scrollbar').classes('vc-virtual-list-scrollbar-visible')
    expect(visible()).toBe(true)

    await wrapper.setProps({ showScrollBar: false })
    expect(visible()).toBe(false)

    await wrapper.setProps({ showScrollBar: true })
    expect(visible()).toBe(true)
  })
})
