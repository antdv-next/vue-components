import createNode from '@v-c/util/dist/createNode'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive, ref } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Listy from '../../src'
import { createItems, createScroller, flush, getTop, HEADER_HEIGHT, mockLayout } from '../utils'
import Probe from './Probe.vue'

const group = { key: (item: any) => item.group, title: (key: any, items: any[]) => `${key} (${items.length})` }

describe('listy in a plain Vapor app', () => {
  beforeEach(mockLayout)
  afterEach(() => vi.restoreAllMocks())

  async function mountListy(props: Record<string, any> = {}) {
    const res = mountVapor(Listy, {
      items: createItems(3),
      rowKey: 'id',
      height: 100,
      itemHeight: 20,
      itemRender: (item: any, index: number) => `${index}-${item.id}`,
      ...props,
    })
    await flush()
    const root = () => res.host.firstElementChild as HTMLElement
    const all = (selector = '.vc-listy-item') => [...root().querySelectorAll<HTMLElement>(selector)]
    const texts = (selector?: string) => all(selector).map(el => el.textContent!.trim())
    const update = async (next: Record<string, any>) => {
      Object.assign(res.state, next)
      await flush()
    }
    return { ...res, root, all, texts, update, scrollTo: createScroller(() => res.instance) }
  }

  describe.each([true, false])('virtual: %s', (virtual) => {
    it('renders and updates', async () => {
      const { root, all, texts, update } = await mountListy({ virtual, group, 'class': 'own', 'style': { margin: '4px' }, 'data-x': '1' })
      expect(root().className).toBe('vc-listy own')
      expect(root().style.margin).toBe('4px')
      expect(root().dataset.x).toBe('1')
      expect(texts('.vc-listy-group-header')).toEqual(['G0 (3)'])
      expect(texts()).toEqual(['0-0', '1-1', '2-2'])

      const [item] = all()
      await update({
        classNames: { root: 'c-root', item: 'c-item', groupHeader: 'c-header' },
        styles: { root: { color: 'red' }, item: { color: 'blue' } },
        direction: 'rtl',
      })
      expect(root().classList).toContain('c-root')
      expect(root().dir).toBe('rtl')
      expect(root().style.color).toBe('red')
      expect(all()[0]).toBe(item)
      expect(item.className).toBe('vc-listy-item c-item')
      expect(item.style.color).toBe('blue')
      expect(all('.c-header')).toHaveLength(1)

      await update({ group: undefined, itemRender: (item: any) => document.createTextNode(`node ${item.id}`) })
      expect(texts('.vc-listy-group-header')).toEqual([])
      expect(texts()).toEqual(['node 0', 'node 1', 'node 2'])
    })

    it('keeps the content of the items that stay', async () => {
      const onMount = vi.fn()
      const onUnmount = vi.fn()
      const itemRender = vi.fn((item: any) => createNode(Probe, () => ({ text: item.id, onMount, onUnmount })))
      const items = createItems(6, 3)
      const { all, texts, update } = await mountListy({ virtual, group, height: 300, items, itemRender })
      const buttons = all('button')
      expect(itemRender).toHaveBeenCalledTimes(6)

      // Moves the rows of the second group
      await update({ items: [...items, { id: 6, group: 'G0' }] })
      expect(texts()).toEqual(['0', '1', '2', '6', '3', '4', '5'])
      expect(all('button').filter(el => el.textContent!.trim() !== '6')).toEqual(buttons)
      expect(itemRender).toHaveBeenCalledTimes(7)
      expect(onUnmount).not.toHaveBeenCalled()
      expect(texts('.vc-listy-group-header')).toEqual(['G0 (4)', 'G1 (3)'])

      await update({ items: items.slice(0, 2) })
      expect(all('button')).toEqual(buttons.slice(0, 2))
      expect(onUnmount).toHaveBeenCalledTimes(5)

      await update({ items: undefined })
      expect(onUnmount).toHaveBeenCalledTimes(7)
      expect(onMount).toHaveBeenCalledTimes(7)
    })

    it('follows reactive items and state', async () => {
      const items = reactive<any[]>([{ id: 1, name: 'one', group: 'a' }, { id: 2, name: 'two', group: 'b' }])
      const suffix = ref('!')
      const { all, texts } = await mountListy({
        virtual,
        group,
        items,
        itemRender: (item: any) => createNode(Probe, () => ({ text: item.name + suffix.value })),
      })
      const buttons = all('button')
      suffix.value = '?'
      items[0].name = 'first'
      await flush()
      expect(texts()).toEqual(['first?', 'two?'])
      expect(all('button')).toEqual(buttons)
      items.push({ id: 3, name: 'three', group: 'a' })
      await flush()
      expect(texts('.vc-listy-group-header')).toEqual(['a (2)', 'b (1)'])
      expect(texts()).toEqual(['first?', 'three?', 'two?'])
    })

    it('calls the listeners', async () => {
      const onClick = vi.fn()
      const onPick = vi.fn()
      const onScroll = vi.fn()
      const { root, all } = await mountListy({
        virtual,
        onClick,
        onScroll,
        itemRender: (item: any) => createNode(Probe, () => ({ text: '', onPick: () => onPick(item.id) })),
      })
      all('button')[1].click()
      expect(onPick).toHaveBeenCalledWith(1)
      expect(onClick).toHaveBeenCalledTimes(1)
      const holder = root().querySelector('.vc-listy-holder') ?? root()
      holder.dispatchEvent(new Event('scroll'))
      expect(onScroll).toHaveBeenCalledTimes(1)
    })
  })

  it('scrolls by its method, with and without virtual scrolling', async () => {
    const { root, update, scrollTo } = await mountListy({ items: createItems(50), group, sticky: true })
    await scrollTo({ groupKey: 'G5', align: 'top' })
    await scrollTo({ key: 25, align: 'top' })
    const holder = () => root().querySelector('.vc-listy-holder')!
    // The header of the group stays above the item
    expect(getTop('.vc-listy-item', '25-25')).toBe(HEADER_HEIGHT)

    await update({ virtual: false })
    await scrollTo(35)
    expect(root().scrollTop).toBe(35)
    await update({ virtual: true })
    await scrollTo(40)
    expect(holder().scrollTop).toBe(40)
  })

  it('has one sticky header, which stays while it scrolls', async () => {
    const onMount = vi.fn()
    const onUnmount = vi.fn()
    const title = vi.fn((key: any) => createNode(Probe, () => ({ text: key, onMount, onUnmount })))
    const { root, state, update, scrollTo } = await mountListy({ items: createItems(50), sticky: true, group: { ...group, title } })
    const holder = () => root().querySelector<HTMLElement>('.vc-listy-group-header-holder')
    const header = () => holder()!.firstElementChild!
    const element = header()
    const button = element.querySelector('button')
    expect(root().lastElementChild).toBe(holder())
    expect(button!.textContent!.trim()).toBe('G0')

    title.mockClear()
    await scrollTo(5)
    expect(header()).toBe(element)
    expect(element.querySelector('button')).toBe(button)
    expect(title).not.toHaveBeenCalled()

    await scrollTo({ groupKey: 'G7', align: 'top' })
    expect(header()).toBe(element)
    expect(element.textContent!.trim()).toBe('G7')

    await update({ items: [...state.items, { id: -1, group: 'last' }] })
    expect(header()).toBe(element)

    await update({ sticky: false })
    expect(holder()).toBeNull()
    await update({ sticky: true })
    expect(header().textContent!.trim()).toBe('G7')

    await update({ items: [] })
    expect(root().querySelector('button')).toBeNull()
    expect(onUnmount).toHaveBeenCalledTimes(onMount.mock.calls.length)
  })
})
