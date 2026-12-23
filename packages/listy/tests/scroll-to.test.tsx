import type { ListyRef } from '../src'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref, shallowReactive } from 'vue'
import Listy from '../src'
import { createItems, createScroller, flush, getTop, HEADER_HEIGHT, mockLayout, ROW_HEIGHT } from './utils'

const group = { key: (item: any) => item.group, title: (key: any) => <b>{key}</b> }

describe('scrollTo', () => {
  let scrolled: any[]
  let wrapper: ReturnType<typeof mount> | undefined

  beforeEach(() => {
    scrolled = []
    mockLayout()
    // jsdom has neither
    vi.stubGlobal('CSS', { escape: (value: string) => value.replace(/[^\w-]/g, '\\$&') })
    HTMLElement.prototype.scrollIntoView = function (options) {
      scrolled.push([this.dataset.key, this.style.scrollMarginTop, this.style.scrollMarginBottom, options])
    }
  })

  afterEach(() => {
    wrapper?.unmount()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    delete (HTMLElement.prototype as any).scrollIntoView
  })

  async function genList(props: Record<string, any> = {}) {
    const list = ref<ListyRef>()
    const state = shallowReactive<Record<string, any>>({
      items: createItems(50),
      rowKey: 'id',
      height: 100,
      itemHeight: 20,
      itemRender: (item: any) => <span>{item.id}</span>,
      ...props,
    })
    wrapper = mount(() => <Listy ref={list} {...state as any} />, { attachTo: document.body })
    await flush()
    const root = () => document.querySelector<HTMLElement>('.vc-listy')!
    return { state, list, root, scrollTo: createScroller(() => list.value) }
  }

  describe('without virtual scrolling', () => {
    it('goes to a position', async () => {
      const { root, scrollTo } = await genList({ virtual: false })
      await scrollTo(40)
      expect(root().scrollTop).toBe(40)
      await scrollTo({ left: 15 })
      expect([root().scrollTop, root().scrollLeft]).toEqual([40, 15])
      await scrollTo({ top: 0, left: 0 })
      expect([root().scrollTop, root().scrollLeft]).toEqual([0, 0])
      await scrollTo(null)
      await scrollTo(undefined)
      expect(scrolled).toEqual([])
    })

    it('goes to an item and to a group', async () => {
      const { root, scrollTo } = await genList({ virtual: false, group })
      await scrollTo({ key: 7 })
      await scrollTo({ key: 7, align: 'top', offset: 5 })
      await scrollTo({ key: 7, align: 'bottom', offset: 5 })
      await scrollTo({ groupKey: 'G2', align: 'top' })
      await scrollTo({ key: 'missing' })
      expect(scrolled).toEqual([
        ['item:7', '0px', '0px', { block: 'nearest', inline: 'nearest' }],
        ['item:7', '5px', '5px', { block: 'start', inline: 'nearest' }],
        ['item:7', '5px', '5px', { block: 'end', inline: 'nearest' }],
        ['group:G2', '0px', '0px', { block: 'start', inline: 'nearest' }],
      ])
      const target = root().querySelector<HTMLElement>('[data-key="item:7"]')!
      expect(target.style.scrollMarginTop).toBe('')
      expect(target.style.scrollMarginBottom).toBe('')
    })

    it('leaves space for the sticky header above an item', async () => {
      const { state, scrollTo } = await genList({ virtual: false, sticky: true, group })
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ height: 0, top: 0, bottom: 0 } as any)
      await scrollTo({ key: 7, align: 'top', offset: 5 })
      await scrollTo({ key: 7, align: 'bottom' })
      await scrollTo({ groupKey: 'G2' })
      state.sticky = false
      await flush()
      await scrollTo({ key: 7, align: 'top' })
      expect(scrolled.map(([, top]) => top)).toEqual([`${HEADER_HEIGHT + 5}px`, '0px', '0px', '0px'])
    })
  })

  describe('with virtual scrolling', () => {
    it('goes to a position', async () => {
      const { root, scrollTo } = await genList()
      const holder = root().querySelector('.vc-listy-holder')!
      await scrollTo(40)
      expect(holder.scrollTop).toBe(40)
      await scrollTo({ top: 60 })
      expect(holder.scrollTop).toBe(60)
      await scrollTo(null)
      expect(holder.scrollTop).toBe(60)
    })

    it('goes to an item and to a group', async () => {
      const { scrollTo } = await genList({ group })
      await scrollTo({ key: 27, align: 'top' })
      expect(getTop('.vc-listy-item', '27')).toBe(0)
      await scrollTo({ key: 27, align: 'top', offset: 5 })
      expect(getTop('.vc-listy-item', '27')).toBe(5)
      await scrollTo({ key: 12, align: 'bottom' })
      expect(getTop('.vc-listy-item', '12')).toBe(100 - ROW_HEIGHT)
      await scrollTo({ groupKey: 'G6', align: 'top' })
      expect(getTop('.vc-listy-group-header', 'G6')).toBe(0)
      await scrollTo({ groupKey: 'G6', align: 'top', offset: 7 })
      expect(getTop('.vc-listy-group-header', 'G6')).toBe(7)
    })

    it('leaves space for the sticky header above an item', async () => {
      const { scrollTo } = await genList({ sticky: true, group })
      // Until the header is measured it is as high as `itemHeight`
      await scrollTo({ groupKey: 'G5', align: 'top' })
      await scrollTo({ key: 27, align: 'top' })
      expect(getTop('.vc-listy-item', '27')).toBe(HEADER_HEIGHT)
      await scrollTo({ key: 27, align: 'top', offset: 5 })
      expect(getTop('.vc-listy-item', '27')).toBe(HEADER_HEIGHT + 5)
      await scrollTo({ key: 12, align: 'bottom' })
      expect(getTop('.vc-listy-item', '12')).toBe(100 - ROW_HEIGHT)
    })
  })

  it('works after `virtual` was switched', async () => {
    const { state, root, scrollTo } = await genList({ virtual: false })
    state.virtual = true
    await flush()
    await scrollTo(40)
    expect(root().querySelector('.vc-listy-holder')!.scrollTop).toBe(40)
    state.virtual = false
    await flush()
    await scrollTo(30)
    expect(root().scrollTop).toBe(30)
  })
})
