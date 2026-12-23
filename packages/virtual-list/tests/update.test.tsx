import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import VirtualList from '../src'
import NestedHost from './fixtures/NestedHost.vue'
import TemplateHost from './fixtures/TemplateHost.vue'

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

  it.each([true, false])('keeps the rendered rows when only other props change, virtual=%s', async (virtual) => {
    const slot = vi.fn(({ item }: any) => h('div', item.id))
    const plainSlot = vi.fn(({ item }: any) => h('div', item.id))
    const style = shallowRef({ color: 'red' })
    const list = { data, height: 100, itemHeight: 20, itemKey: 'id', virtual }

    // Vue wraps this function again on every render of the parent
    const plain = mount(defineComponent(() => () => h(VirtualList as any, { ...list, style: style.value }, { default: plainSlot })))
    // The parent passes a new function on every render, but the slot is stable
    const template = mount(TemplateHost as any, { props: { list, listStyle: style.value, render: slot } })
    // Vue doesn't keep stable slots inside the slot of a render function component
    const nested = mount(NestedHost as any, { props: { list, listStyle: style.value, render: slot } })
    await nextTick()
    await nextTick()
    expect(slot).toHaveBeenCalled()
    expect(plainSlot).toHaveBeenCalled()
    slot.mockClear()
    plainSlot.mockClear()

    style.value = { color: 'blue' }
    template.setProps({ listStyle: style.value })
    nested.setProps({ listStyle: style.value })
    await nextTick()
    expect(plain.attributes('style')).toContain('blue')
    expect(template.attributes('style')).toContain('blue')
    expect(nested.find('section > div').attributes('style')).toContain('blue')
    expect(slot).not.toHaveBeenCalled()
    // The interop plugin renders the vnode slots of a Vapor component again whenever a render
    // function of the parent runs, before the component could tell that they are the same
    if (!(VirtualList as any).__vapor)
      expect(plainSlot).not.toHaveBeenCalled()
  })

  // Vapor needs reactive items or new ones
  it.skipIf((VirtualList as any).__vapor)('renders items that were changed in place once the data is replaced', async () => {
    const list = [{ id: 0, text: 'a' }, { id: 1, text: 'b' }]
    const wrapper = mount(VirtualList as any, {
      props: { data: list, height: 100, itemHeight: 20, itemKey: 'id' },
      slots: { default: ({ item }: any) => h('div', { class: 'row' }, item.text) },
    })
    list[1].text = 'changed'
    await wrapper.setProps({ data: [...list] })
    expect(wrapper.findAll('.row').map(row => row.text())).toEqual(['a', 'changed'])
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

  it('reads only the keys of the rendered items when the data is replaced', async () => {
    const createData = (count: number) => Array.from({ length: count }, (_, id) => ({ id }))
    const itemKey = vi.fn((item: any) => item.id)
    const list = createData(1000)
    const wrapper = mount(VirtualList as any, {
      props: { data: list, height: 100, itemHeight: 20, itemKey },
      slots: { default: ({ item }: any) => h('div', { class: 'row' }, item.id) },
    })
    await nextTick()
    const rows = () => wrapper.findAll('.row').map(row => row.text())
    expect(rows()).toEqual(['0', '1', '2', '3', '4', '5', '6'])

    itemKey.mockClear()
    await wrapper.setProps({ data: [...list, { id: 'last' }] })
    await nextTick()
    expect(rows()).toEqual(['0', '1', '2', '3', '4', '5', '6'])
    expect(itemKey.mock.calls.length).toBeLessThan(50)

    await wrapper.setProps({ data: [{ id: 'first' }, ...list] })
    await nextTick()
    expect(rows()).toEqual(['first', '0', '1', '2', '3', '4', '5'])

    await wrapper.setProps({ data: createData(3) })
    await nextTick()
    expect(rows()).toEqual(['0', '1', '2'])

    wrapper.unmount()
  })
})
