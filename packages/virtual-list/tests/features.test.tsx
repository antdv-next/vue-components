import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import VirtualList from '../src'

const createData = (count: number) => Array.from({ length: count }, (_, id) => ({ id }))
const base = { data: createData(100), height: 100, itemHeight: 20, itemKey: 'id' }

describe('virtual list features', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  async function flush() {
    await nextTick()
    await nextTick()
    await nextTick()
  }

  async function genList(props: Record<string, any> = {}, attrs: Record<string, any> = {}, slot?: (props: any) => any) {
    const wrapper = mount(VirtualList as any, {
      props: { ...base, ...props },
      attrs,
      slots: { default: slot ?? (({ item }: any) => <div class="row">{item.id}</div>) },
      attachTo: document.body,
    })
    await flush()
    return wrapper
  }

  const rows = (wrapper: any): string[] => wrapper.findAll('.row').map((row: any) => row.text())
  const holder = (wrapper: any): HTMLElement => wrapper.find('.vc-virtual-list-holder').element
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => String(from + i))

  it('renders its structure', async () => {
    const wrapper = await genList(
      { innerProps: { role: 'listbox', id: 'inner' }, component: 'ul' },
      { 'class': 'own', 'style': { color: 'red' }, 'data-x': '1', 'aria-label': 'list' },
    )
    const root = wrapper.element as HTMLElement
    expect(root.getAttributeNames()).toEqual(['data-x', 'aria-label', 'style', 'class'])
    expect(root.className).toBe('vc-virtual-list own')
    expect(root.style.position).toBe('relative')
    expect(root.style.color).toBe('red')

    const ul = holder(wrapper)
    expect(ul.tagName).toBe('UL')
    expect(ul.parentElement).toBe(root)
    expect(ul.getAttribute('style')).toBe('height: 100px; overflow-y: hidden; overflow-anchor: none;')

    const filler = ul.firstElementChild as HTMLElement
    expect(filler.style.height).toBe('2000px')
    expect(filler.style.position).toBe('relative')
    const inner = filler.firstElementChild as HTMLElement
    expect(inner.getAttributeNames()).toEqual(['style', 'class', 'role', 'id'])
    expect(inner.className).toBe('vc-virtual-list-holder-inner')
    expect(inner.style.transform).toBe('translateY(0px)')
    expect(rows(wrapper)).toEqual(range(0, 6))

    const scrollbar = root.lastElementChild as HTMLElement
    expect(scrollbar.className).toBe('vc-virtual-list-scrollbar vc-virtual-list-scrollbar-vertical vc-virtual-list-scrollbar-visible')
    expect(scrollbar.firstElementChild!.className).toBe('vc-virtual-list-scrollbar-thumb')
    wrapper.unmount()
  })

  it('updates its attributes after mount', async () => {
    const wrapper = await genList()
    await wrapper.setProps({ 'class': 'later', 'data-later': '1', 'style': { color: 'blue' }, 'prefixCls': 'my' })
    const root = wrapper.element as HTMLElement
    expect(root.className).toBe('my later')
    expect(root.dataset.later).toBe('1')
    expect(root.style.color).toBe('blue')
    expect(root.style.position).toBe('relative')
    expect(wrapper.find('.my-holder .my-holder-inner').exists()).toBe(true)
    wrapper.unmount()
  })

  it('uses `maxHeight` without `fullHeight`, and the sizes of `style` without `height`', async () => {
    const wrapper = await genList({ fullHeight: false })
    expect(holder(wrapper).style.maxHeight).toBe('100px')
    expect(holder(wrapper).style.height).toBe('')

    await wrapper.setProps({ height: undefined, style: { maxHeight: '80px' } })
    expect(holder(wrapper).style.maxHeight).toBe('80px')
    expect(holder(wrapper).style.overflowY).toBe('auto')
    expect(rows(wrapper)).toHaveLength(100)

    await wrapper.setProps({ style: undefined })
    expect(holder(wrapper).style.maxHeight).toBe('')
    expect(holder(wrapper).style.overflowY).toBe('')
    wrapper.unmount()
  })

  it('renders everything when `virtual` is off', async () => {
    const wrapper = await genList({ virtual: false })
    expect(rows(wrapper)).toHaveLength(100)
    expect(holder(wrapper).style.overflowY).toBe('auto')
    expect((holder(wrapper).firstElementChild as HTMLElement).getAttribute('style')).toBeFalsy()
    expect(wrapper.find('.vc-virtual-list-scrollbar').exists()).toBe(false)

    await wrapper.setProps({ virtual: true })
    await flush()
    expect(rows(wrapper)).toEqual(range(0, 6))
    wrapper.unmount()
  })

  it('has no rows for `null` data and gets them later', async () => {
    const wrapper = await genList({ data: null })
    expect(rows(wrapper)).toEqual([])
    await wrapper.setProps({ data: createData(2) })
    expect(rows(wrapper)).toEqual(['0', '1'])
    wrapper.unmount()
  })

  it('moves the visible range and reports it', async () => {
    const onScroll = vi.fn()
    const onVirtualScroll = vi.fn()
    const onVisibleChange = vi.fn()
    const wrapper = await genList({ onScroll, onVirtualScroll, onVisibleChange })
    onVisibleChange.mockClear()

    holder(wrapper).scrollTop = 200
    await wrapper.find('.vc-virtual-list-holder').trigger('scroll')
    await flush()

    expect(onScroll).toHaveBeenCalledTimes(1)
    expect(onVirtualScroll).toHaveBeenCalledWith({ x: 0, y: 200 })
    expect((wrapper.vm as any).getScrollInfo()).toEqual({ x: 0, y: 200 })
    expect(rows(wrapper)).toEqual(range(10, 16))
    expect((wrapper.find('.vc-virtual-list-holder-inner').element as HTMLElement).style.transform).toBe('translateY(200px)')
    expect(onVisibleChange).toHaveBeenCalledTimes(1)
    expect(onVisibleChange.mock.calls[0][0]).toEqual(base.data.slice(10, 17))
    expect(onVisibleChange.mock.calls[0][1]).toEqual(base.data)
    wrapper.unmount()
  })

  it('passes `item`, `index`, `style` and `offsetX` to the slot', async () => {
    const wrapper = await genList({ scrollWidth: 300 }, {}, ({ item, index, style, offsetX }: any) => (
      <div class="row" style={style}>{`${item.id}-${index}-${offsetX}`}</div>
    ))
    const [row] = wrapper.findAll('.row')
    expect(row.text()).toBe('0-0-0')
    expect((row.element as HTMLElement).style.width).toBe('300px')

    ;(wrapper.vm as any).scrollTo({ left: 40 })
    await flush()
    expect(rows(wrapper)[1]).toBe('1-1-40')
    expect((wrapper.find('.vc-virtual-list-holder-inner').element as HTMLElement).style.marginLeft).toBe('-40px')
    expect((wrapper.vm as any).getScrollInfo()).toEqual({ x: 40, y: 0 })

    await wrapper.setProps({ scrollWidth: 20 })
    await flush()
    expect(rows(wrapper)[1]).toBe('1-1-20')
    expect((wrapper.find('.row').element as HTMLElement).style.width).toBe('20px')
    wrapper.unmount()
  })

  it('shows two scrollbars with their own styles, also in rtl', async () => {
    const wrapper = await genList({
      scrollWidth: 300,
      direction: 'rtl',
      showScrollBar: true,
      styles: {
        horizontalScrollBar: { color: 'red' },
        horizontalScrollBarThumb: { color: 'blue' },
        verticalScrollBar: { color: 'green' },
        verticalScrollBarThumb: { color: 'pink' },
      },
    })
    expect(wrapper.attributes('dir')).toBe('rtl')
    expect(wrapper.classes()).toContain('vc-virtual-list-rtl')

    const vertical = wrapper.find('.vc-virtual-list-scrollbar-vertical').element as HTMLElement
    const horizontal = wrapper.find('.vc-virtual-list-scrollbar-horizontal').element as HTMLElement
    expect(vertical.style.color).toBe('green')
    expect(vertical.style.left).toBe('0px')
    expect((vertical.firstElementChild as HTMLElement).style.color).toBe('pink')
    expect(horizontal.style.color).toBe('red')
    expect(horizontal.style.height).toBe('8px')
    expect((horizontal.firstElementChild as HTMLElement).style.color).toBe('blue')
    expect((horizontal.firstElementChild as HTMLElement).style.right).toBe('0px')

    ;(wrapper.vm as any).scrollTo({ left: 40 })
    await flush()
    expect((wrapper.vm as any).getScrollInfo()).toEqual({ x: -40, y: 0 })
    expect((wrapper.find('.vc-virtual-list-holder-inner').element as HTMLElement).style.marginRight).toBe('-40px')

    await wrapper.setProps({ direction: undefined, styles: undefined })
    expect(wrapper.attributes('dir')).toBeUndefined()
    expect(vertical.style.color).toBe('')
    expect(vertical.style.left).toBe('')
    expect(vertical.style.right).toBe('0px')
    wrapper.unmount()
  })

  it('drags the thumb', async () => {
    const wrapper = await genList()
    const scrollbar = wrapper.find('.vc-virtual-list-scrollbar')
    vi.spyOn(scrollbar.element, 'getBoundingClientRect').mockReturnValue({ height: 100, width: 8 } as DOMRect)
    const thumb = scrollbar.find('.vc-virtual-list-scrollbar-thumb')
    const mouse = (type: string, pageY: number) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true })
      Object.defineProperty(event, 'pageY', { value: pageY })
      return event
    }

    thumb.element.dispatchEvent(mouse('mousedown', 0))
    await nextTick()
    expect(thumb.classes()).toContain('vc-virtual-list-scrollbar-thumb-moving')
    expect(holder(wrapper).style.pointerEvents).toBe('none')

    window.dispatchEvent(mouse('mousemove', 40))
    await new Promise(resolve => setTimeout(resolve, 50))
    // The thumb takes 20 of the 100 pixels, 1900 are out of view
    expect((wrapper.vm as any).getScrollInfo().y).toBe(950)
    expect(rows(wrapper)).toContain('48')

    window.dispatchEvent(mouse('mouseup', 40))
    await nextTick()
    expect(thumb.classes()).not.toContain('vc-virtual-list-scrollbar-thumb-moving')
    expect(holder(wrapper).style.pointerEvents).toBe('')
    wrapper.unmount()
  })

  it('hides the scrollbar some time after a scroll', async () => {
    const wrapper = await genList()
    const scrollbar = wrapper.find('.vc-virtual-list-scrollbar')
    const element = scrollbar.element as HTMLElement
    vi.useFakeTimers()

    ;(wrapper.vm as any).scrollTo(null)
    vi.advanceTimersByTime(3000)
    await nextTick()
    expect(element.style.visibility).toBe('hidden')
    expect(scrollbar.classes()).not.toContain('vc-virtual-list-scrollbar-visible')

    element.dispatchEvent(new MouseEvent('mousemove'))
    await nextTick()
    expect(element.style.visibility).toBe('')

    vi.advanceTimersByTime(3000)
    await nextTick()
    expect(element.style.visibility).toBe('hidden')
    holder(wrapper).dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(scrollbar.classes()).toContain('vc-virtual-list-scrollbar-visible')
    wrapper.unmount()
  })

  it('renders `extraRender` after the rows and keeps it up to date', async () => {
    const extraRender = vi.fn(({ start, end, virtual, scrollTop, offsetX, offsetY, rtl, getSize }: any) =>
      <div class="extra">{[start, end, virtual, scrollTop, offsetX, offsetY, rtl, getSize(3).top].join()}</div>)
    const wrapper = await genList({ extraRender })
    const inner = wrapper.find('.vc-virtual-list-holder-inner').element
    expect(inner.lastElementChild!.className).toBe('extra')
    expect(wrapper.find('.extra').text()).toBe('0,6,true,0,0,0,false,60')

    ;(wrapper.vm as any).scrollTo(205)
    await flush()
    expect(wrapper.find('.extra').text()).toBe('10,16,true,205,0,200,false,60')

    await wrapper.setProps({ extraRender: () => 'text' })
    expect(wrapper.find('.extra').exists()).toBe(false)
    expect(inner.textContent!.endsWith('text')).toBe(true)

    await wrapper.setProps({ extraRender: undefined })
    expect(inner.lastElementChild!.className).toBe('row')
    expect(inner.textContent!.endsWith('text')).toBe(false)
    wrapper.unmount()
  })

  it('unwraps `nativeElement`', async () => {
    const wrapper = await genList()
    expect((wrapper.vm as any).nativeElement).toBe(wrapper.element)
    wrapper.unmount()
  })

  it('removes its listeners', async () => {
    const add = vi.spyOn(document, 'addEventListener')
    const remove = vi.spyOn(document, 'removeEventListener')
    const wrapper = await genList()
    const types = add.mock.calls.map(([type]) => type).filter(type => /mouse|drag|drop/.test(type)).sort()
    expect(types).toContain('mousemove')
    wrapper.unmount()
    expect(remove.mock.calls.map(([type]) => type).filter(type => /mouse|drag|drop/.test(type)).sort()).toEqual(expect.arrayContaining(types))
  })
})
