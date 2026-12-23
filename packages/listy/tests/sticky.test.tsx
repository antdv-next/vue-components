import type { ListyRef } from '../src'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref, shallowReactive } from 'vue'
import Listy from '../src'
import { createItems, createScroller, flush, HEADER_HEIGHT, mockLayout, ROW_HEIGHT } from './utils'

const GROUP_HEIGHT = HEADER_HEIGHT + 5 * ROW_HEIGHT

describe('sticky group header', () => {
  let wrapper: ReturnType<typeof mount> | undefined

  beforeEach(mockLayout)

  afterEach(() => {
    wrapper?.unmount()
    vi.restoreAllMocks()
  })

  async function genList(props: Record<string, any> = {}) {
    const list = ref<ListyRef>()
    const state = shallowReactive<Record<string, any>>({
      items: createItems(50),
      rowKey: 'id',
      height: 100,
      itemHeight: 20,
      sticky: true,
      group: { key: 'group', title: (key: any, items: any[]) => <b>{`${key} (${items.length})`}</b> },
      itemRender: (item: any) => <span>{item.id}</span>,
      ...props,
    })
    state.group = { ...state.group, key: (item: any) => item.group }
    wrapper = mount(() => <Listy ref={list} {...state as any} />, { attachTo: document.body })
    await flush()
    const root = () => document.querySelector<HTMLElement>('.vc-listy')!
    const holder = () => root().querySelector<HTMLElement>('.vc-listy-group-header-holder')
    const header = () => holder()?.querySelector<HTMLElement>('.vc-listy-group-header-fixed')
    return { state, root, holder, header, scrollTo: createScroller(() => list.value) }
  }

  it('is a copy of the header, at the end of the root', async () => {
    const { root, holder } = await genList({
      classNames: { groupHeader: 'c-header' },
      styles: { groupHeader: { color: 'green', top: '50px' } },
    })
    expect(holder()!.parentElement).toBe(root())
    expect(root().lastElementChild).toBe(holder())
    expect(holder()!.outerHTML.replace(/<!--.*?-->/g, '')).toMatchInlineSnapshot(`"<div class="vc-listy-group-header-holder"><div class="vc-listy-group-header vc-listy-group-header-fixed c-header" style="color: green; top: 0px;"><b>G0 (5)</b></div></div>"`)
    wrapper!.unmount()
    expect(document.querySelector('.vc-listy-group-header-holder')).toBeNull()
  })

  it('follows the scroll position', async () => {
    const { header, scrollTo } = await genList()
    expect(header()!.textContent).toBe('G0 (5)')
    await scrollTo(GROUP_HEIGHT - 2)
    expect(header()!.textContent).toBe('G0 (5)')
    // A pixel before the next one is at the top
    await scrollTo(GROUP_HEIGHT - 1)
    expect(header()!.textContent).toBe('G1 (5)')
    await scrollTo({ groupKey: 'G7', align: 'top' })
    expect(header()!.textContent).toBe('G7 (5)')
    await scrollTo({ key: 28, align: 'top' })
    expect(header()!.textContent).toBe('G5 (5)')
    await scrollTo(0)
    expect(header()!.textContent).toBe('G0 (5)')
  })

  it('keeps its element while it scrolls', async () => {
    const { header, scrollTo } = await genList()
    const element = header()
    await scrollTo(20)
    await scrollTo({ groupKey: 'G7', align: 'top' })
    expect(header()).toBe(element)
  })

  it('has groups with falsy keys', async () => {
    const items = createItems(50).map((item, index) => ({ ...item, group: index < 5 ? 0 : index < 10 ? '' : 1 }))
    const { header, scrollTo } = await genList({ items })
    expect(header()!.textContent).toBe('0 (5)')
    await scrollTo(GROUP_HEIGHT)
    expect(header()!.textContent).toBe(' (5)')
  })

  it.each([
    ['ltr', -120],
    ['rtl', 120],
  ])('scrolls with the content in %s', async (direction, translateX) => {
    const { header, scrollTo } = await genList({ direction, scrollWidth: 800 })
    await scrollTo({ left: 120 })
    expect(header()!.style.width).toBe('800px')
    expect(header()!.style.transform).toBe(`translateX(${translateX}px)`)
  })

  it('follows the items and the group', async () => {
    const { state, header } = await genList()
    state.items = createItems(50, 10)
    await flush()
    expect(header()!.textContent).toBe('G0 (10)')
    state.group = { ...state.group, title: (key: any) => <i>{`new ${key}`}</i> }
    await flush()
    expect(header()!.innerHTML).toContain('<i>new G0</i>')
    state.classNames = { groupHeader: 'c-header' }
    state.styles = { groupHeader: { color: 'green' } }
    await flush()
    expect(header()!.classList).toContain('c-header')
    expect(header()!.style.color).toBe('green')
  })

  it('is only there when it is needed', async () => {
    const { state, holder } = await genList()
    const { items, group } = state
    for (const [off, on] of [
      [{ sticky: false }, { sticky: true }],
      [{ group: undefined }, { group }],
      [{ items: [] }, { items }],
      // Not enough to scroll
      [{ items: items.slice(0, 1) }, { items }],
      [{ virtual: false }, { virtual: true }],
    ]) {
      Object.assign(state, off)
      await flush()
      expect(holder()).toBeNull()
      Object.assign(state, on)
      await flush()
      expect(holder()).not.toBeNull()
    }
  })

  it('has the class of a sticky header without virtual scrolling', async () => {
    const { state, root, holder } = await genList({ virtual: false })
    const header = root().querySelector('.vc-listy-group-header')!
    expect(holder()).toBeNull()
    expect(header.className).toBe('vc-listy-group-header vc-listy-group-header-sticky')
    state.sticky = false
    await flush()
    expect(header.className).toBe('vc-listy-group-header')
  })
})
