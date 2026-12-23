import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, mergeProps, nextTick, reactive, ref, shallowReactive } from 'vue'
import Listy from '../src'
import { createItems, flush, mockLayout } from './utils'

const group = { key: (item: any) => item.group, title: (key: any, items: any[]) => `${key} (${items.length})` }

/** The placeholders and the order of declarations are up to the way a component is written. */
function getHtml(element: Element) {
  return element.outerHTML.replace(/<!--.*?-->/g, '')
}

describe('listy', () => {
  beforeEach(mockLayout)

  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  async function genList(props: Record<string, any> = {}) {
    const state = shallowReactive<Record<string, any>>({
      items: createItems(3, 2),
      rowKey: 'id',
      height: 100,
      itemHeight: 20,
      itemRender: (item: any, index: number) => <span>{`${index}-${item.id}`}</span>,
      ...props,
    })
    const wrapper = mount(() => <Listy {...state as any} />, { attachTo: document.body })
    await flush()
    const root = () => wrapper.element.parentElement!.querySelector<HTMLElement>('.vc-listy')!
    const texts = (selector = '.vc-listy-item') => [...root().querySelectorAll(selector)].map(el => el.textContent)
    const update = async (next: Record<string, any>) => {
      Object.assign(state, next)
      await flush()
    }
    return { wrapper, state, root, texts, update }
  }

  describe('without virtual scrolling', () => {
    it('renders the items', async () => {
      const { root } = await genList({ 'virtual': false, 'data-x': '1' })
      expect(getHtml(root())).toMatchInlineSnapshot(`"<div data-x="1" class="vc-listy" style="max-height: 100px; overflow-y: auto; overflow-anchor: none;"><div class="vc-listy-item" data-key="item:0"><span>0-0</span></div><div class="vc-listy-item" data-key="item:1"><span>1-1</span></div><div class="vc-listy-item" data-key="item:2"><span>2-2</span></div></div>"`)
    })

    it('renders sections with sticky headers', async () => {
      const { root } = await genList({
        virtual: false,
        sticky: true,
        group,
        direction: 'rtl',
        prefixCls: 'vc-listy',
        class: 'own',
        classNames: { root: 'c-root', item: 'c-item', groupHeader: 'c-header' },
        styles: { root: { color: 'red' }, item: { color: 'blue' }, groupHeader: { color: 'green' } },
      })
      expect(getHtml(root())).toMatchInlineSnapshot(`"<div class="vc-listy vc-listy-rtl own c-root" dir="rtl" style="max-height: 100px; overflow-y: auto; overflow-anchor: none; color: red;"><div class="vc-listy-group-section" data-key="group:G0"><div class="vc-listy-group-header vc-listy-group-header-sticky c-header" style="color: green;">G0 (2)</div><div class="vc-listy-item c-item" style="color: blue;" data-key="item:0"><span>0-0</span></div><div class="vc-listy-item c-item" style="color: blue;" data-key="item:1"><span>1-1</span></div></div><div class="vc-listy-group-section" data-key="group:G1"><div class="vc-listy-group-header vc-listy-group-header-sticky c-header" style="color: green;">G1 (1)</div><div class="vc-listy-item c-item" style="color: blue;" data-key="item:2"><span>2-2</span></div></div></div>"`)
    })

    it('has no scroll container without a height', async () => {
      const { root } = await genList({ virtual: false, height: undefined })
      expect(root().style.overflowY).toBe('')
    })

    it('calls `onScroll`', async () => {
      const onScroll = vi.fn((e: Event) => e.currentTarget)
      const { root } = await genList({ virtual: false, onScroll })
      root().dispatchEvent(new Event('scroll'))
      expect(onScroll).toHaveBeenCalledTimes(1)
      expect(onScroll).toHaveReturnedWith(root())
    })

    it('calls both listeners that a wrapper has merged', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {})
      const listeners = [vi.fn(), vi.fn()]
      const { root } = await genList({ virtual: false, ...mergeProps({ onScroll: listeners[0] }, { onScroll: listeners[1] }) })
      root().dispatchEvent(new Event('scroll'))
      expect(listeners.map(fn => fn.mock.calls.length)).toEqual([1, 1])
    })

    it('keeps the elements of the items that stay', async () => {
      const { root, texts, state, update } = await genList({ virtual: false, group: undefined })
      const elements = [...root().querySelectorAll('.vc-listy-item')]
      await update({ items: [{ id: -1 }, state.items[2], state.items[0]] })
      expect(texts()).toEqual(['0--1', '1-2', '2-0'])
      const next = [...root().querySelectorAll('.vc-listy-item')]
      expect(next[1]).toBe(elements[2])
      expect(next[2]).toBe(elements[0])
    })
  })

  describe('with virtual scrolling', () => {
    it('renders the items', async () => {
      const { root } = await genList({ 'data-x': '1' })
      expect(getHtml(root())).toMatchInlineSnapshot(`"<div data-x="1" style="position: relative;" class="vc-listy"><div class="vc-listy-holder" style="max-height: 100px; overflow-y: auto; overflow-anchor: none;"><div><div style="display: flex; flex-direction: column;" class="vc-listy-holder-inner"><div class="vc-listy-item"><span>0-0</span></div><div class="vc-listy-item"><span>1-1</span></div><div class="vc-listy-item"><span>2-2</span></div></div></div></div></div>"`)
    })

    it('renders headers between the items', async () => {
      const { root } = await genList({
        group,
        scrollWidth: 300,
        direction: 'rtl',
        class: 'own',
        classNames: { root: 'c-root', item: 'c-item', groupHeader: 'c-header' },
        styles: { root: { color: 'red' }, item: { color: 'blue' }, groupHeader: { color: 'green' } },
      })
      expect(getHtml(root().querySelector('.vc-listy-holder')!)).toMatchInlineSnapshot(`"<div class="vc-listy-holder" style="max-height: 100px; overflow-y: hidden; overflow-anchor: none; overflow-x: hidden;"><div style="height: 120px; position: relative; overflow: hidden;"><div style="display: flex; flex-direction: column; transform: translateY(0px); margin-right: -0px; position: absolute; left: 0px; right: 0px; top: 0px;" class="vc-listy-holder-inner"><div class="vc-listy-group-header c-header" style="color: green; width: 300px;">G0 (2)</div><div class="vc-listy-item c-item" style="color: blue; width: 300px;"><span>0-0</span></div><div class="vc-listy-item c-item" style="color: blue; width: 300px;"><span>1-1</span></div><div class="vc-listy-group-header c-header" style="color: green; width: 300px;">G1 (1)</div><div class="vc-listy-item c-item" style="color: blue; width: 300px;"><span>2-2</span></div></div></div></div>"`)
    })

    it('only renders the items in view', async () => {
      const { texts } = await genList({ items: createItems(1000) })
      expect(texts().length).toBeLessThan(10)
    })

    it('calls `onScroll`', async () => {
      const onScroll = vi.fn((e: Event) => e.currentTarget)
      const { root } = await genList({ items: createItems(100), onScroll })
      const holder = root().querySelector('.vc-listy-holder')!
      holder.dispatchEvent(new Event('scroll'))
      expect(onScroll).toHaveBeenCalledTimes(1)
      expect(onScroll).toHaveReturnedWith(holder)
    })

    it('passes what it does not know to the virtual list', async () => {
      const onVisibleChange = vi.fn()
      const { root, update } = await genList({ items: createItems(100), onVisibleChange, showScrollBar: true })
      await update({ items: createItems(2) })
      expect(onVisibleChange).toHaveBeenCalled()
      await update({ items: createItems(100) })
      expect(root().querySelector('.vc-listy-scrollbar-visible')).not.toBeNull()
    })

    it('keeps the elements of the items that stay', async () => {
      const { root, texts, state, update } = await genList({ group, height: 200 })
      const elements = [...root().querySelectorAll('.vc-listy-item')]
      await update({ items: [{ id: -1, group: 'new' }, ...state.items] })
      expect(texts()).toEqual(['0--1', '1-0', '2-1', '3-2'])
      expect([...root().querySelectorAll('.vc-listy-item')].slice(1)).toEqual(elements)
      expect(texts('.vc-listy-group-header')).toEqual(['new (1)', 'G0 (2)', 'G1 (1)'])
    })
  })

  describe.each([true, false])('virtual: %s', (virtual) => {
    it('renders nothing without items', async () => {
      const { root, texts, update } = await genList({ virtual, items: undefined, group })
      expect(root()).not.toBeNull()
      expect(texts()).toEqual([])
      await update({ items: createItems(1) })
      expect(texts()).toEqual(['0-0'])
      await update({ items: null })
      expect(texts()).toEqual([])
    })

    it('uses its own class prefix', async () => {
      const { wrapper } = await genList({ virtual, prefixCls: 'my', group })
      expect(wrapper.element.parentElement!.querySelector('.my .my-group-header')).not.toBeNull()
      expect(wrapper.element.parentElement!.innerHTML).not.toContain('vc-listy')
    })

    it.each([
      ['text', 'text'],
      [0, '0'],
      [null, ''],
      [false, ''],
      [['a', <b>b</b>], 'ab'],
    ])('renders %j from the render functions', async (content, text) => {
      const { texts } = await genList({ virtual, items: createItems(1), itemRender: () => content, group: { key: 'one', title: () => content } })
      expect(texts()).toEqual([text])
      expect(texts('.vc-listy-group-header')).toEqual([text])
    })

    it('calls the title as a method of the group', async () => {
      const own = {
        key: 'one',
        prefix: 'the ',
        title(key: any) {
          return this.prefix + key
        },
      }
      const { texts } = await genList({ virtual, group: own })
      expect(texts('.vc-listy-group-header')).toEqual(['the one'])
    })

    it('has groups with falsy keys, and gathers items that are apart', async () => {
      const items = [{ id: 1, group: 0 }, { id: 2, group: '' }, { id: 3, group: 0 }]
      const { texts } = await genList({ virtual, items, group })
      expect(texts('.vc-listy-group-header')).toEqual(['0 (2)', ' (1)'])
      expect(texts()).toEqual(['0-1', '2-3', '1-2'])
    })

    it('follows its props', async () => {
      const { root, texts, update } = await genList({ virtual, group })
      await update({
        classNames: { root: 'c-root', item: 'c-item', groupHeader: 'c-header' },
        styles: { root: { color: 'red' }, item: { color: 'blue' }, groupHeader: { color: 'green' } },
        direction: 'rtl',
      })
      expect(root().classList).toContain('c-root')
      expect(root().classList).toContain('vc-listy-rtl')
      expect(root().dir).toBe('rtl')
      expect(root().style.color).toBe('red')
      const item = root().querySelector<HTMLElement>('.vc-listy-item')!
      expect(item.className).toBe('vc-listy-item c-item')
      expect(item.style.color).toBe('blue')
      const header = root().querySelector<HTMLElement>('.vc-listy-group-header')!
      expect(header.className).toBe('vc-listy-group-header c-header')
      expect(header.style.color).toBe('green')

      await update({ classNames: undefined, styles: undefined, direction: undefined })
      expect(item.className).toBe('vc-listy-item')
      expect(item.style.color).toBe('')
      expect(header.className).toBe('vc-listy-group-header')
      expect(root().className).not.toContain('c-root')
      expect(root().style.color).toBe('')

      await update({ group: { key: 'all', title: (key: any) => <i>{key}</i> } })
      expect(texts('.vc-listy-group-header i')).toEqual(['all'])
      await update({ group: undefined })
      expect(texts('.vc-listy-group-header')).toEqual([])
      expect(texts()).toEqual(['0-0', '1-1', '2-2'])
    })

    it('follows reactive items', async () => {
      const items = reactive<any[]>([{ id: 1, name: 'one', group: 'a' }, { id: 2, name: 'two', group: 'b' }])
      const { texts } = await genList({ virtual, items, group, itemRender: (item: any) => h('p', item.name) })
      items[0].name = 'changed'
      await flush()
      expect(texts()).toEqual(['changed', 'two'])
      items[1].group = 'a'
      await flush()
      expect(texts('.vc-listy-group-header')).toEqual(['a (2)'])
    })

    // Vapor only follows reactive or replaced items
    it.skipIf((Listy as any).__vapor)('renders items that were changed in place and are given in another list', async () => {
      const items = [{ id: 1, name: 'one', group: 'a' }]
      const { texts, update } = await genList({
        virtual,
        items,
        itemRender: (item: any) => <p>{item.name}</p>,
        group: { key: 'one', title: (_: any, [item]: any[]) => item.name },
      })
      items[0].name = 'changed'
      await update({ items: [...items] })
      expect(texts()).toEqual(['changed'])
      expect(texts('.vc-listy-group-header')).toEqual(['changed'])
    })

    it('follows state that only the render functions read', async () => {
      const suffix = ref('!')
      const { texts } = await genList({
        virtual,
        items: createItems(2),
        itemRender: (item: any) => <p>{`${item.id}${suffix.value}`}</p>,
        group: { key: 'one', title: () => suffix.value },
      })
      expect(texts()).toEqual(['0!', '1!'])
      suffix.value = '?'
      await nextTick()
      expect(texts()).toEqual(['0?', '1?'])
      expect(texts('.vc-listy-group-header')).toEqual(['?'])
    })

    it('passes the listeners of the content through', async () => {
      const onClick = vi.fn()
      const { root } = await genList({ virtual, itemRender: (item: any) => <button onClick={() => onClick(item.id)} /> })
      root().querySelectorAll('button')[1].click()
      expect(onClick).toHaveBeenCalledWith(1)
    })
  })
})
