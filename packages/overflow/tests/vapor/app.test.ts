import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Overflow from '../../src'
import SlotsHost from '../SlotsHost.vue'
import { getExtra, getItems, getVisible, resize } from '../util'

const createData = (...labels: string[]) => labels.map(label => ({ key: label, label }))
const getRoot = (host: HTMLElement) => host.querySelector<HTMLElement>('.vc-overflow')!
const getTexts = (elements: Element[]) => elements.map(element => element.textContent!.trim())

describe('overflow in a plain Vapor app', () => {
  it('renders and updates with render functions', async () => {
    const el = (tag: string, text: string) => Object.assign(document.createElement(tag), { textContent: text })
    const { host, state } = mountVapor(Overflow, {
      data: createData('A', 'B', 'C'),
      itemKey: 'key',
      maxCount: 1,
      class: 'mine',
      renderItem: (item: any, { index }: any) => el('b', `${index}${item.label}`),
      prefix: 'P',
      suffix: () => el('i', 'S'),
    })
    const root = getRoot(host)
    expect(root.className).toBe('vc-overflow mine')
    expect(getTexts(Array.from(root.children))).toEqual(['P', '0A', '+ 2 ...', 'S'])
    expect(root.querySelector('b')!.parentElement!.className).toBe('vc-overflow-item')

    state.renderRest = (items: any[]) => el('u', items.map(item => item.label).join())
    state.data = createData('B', 'A', 'D')
    state.prefix = undefined
    await nextTick()
    expect(getTexts(Array.from(root.children))).toEqual(['0B', 'A,D', 'S'])
  })

  it('passes attributes and listeners on, and unmounts what it created', async () => {
    const onClick = vi.fn()
    const mountedChild = document.createElement('b')
    const { host, state } = mountVapor(Overflow, { 'data': ['A'], 'renderItem': () => mountedChild, 'component': 'ul', onClick, 'data-x': '1' })
    const root = getRoot(host)
    expect([root.tagName, root.dataset.x]).toEqual(['UL', '1'])
    mountedChild.click()
    expect(onClick).toHaveBeenCalledTimes(1)
    state['data-x'] = '2'
    state.data = []
    await nextTick()
    expect(root.dataset.x).toBe('2')
    expect(mountedChild.isConnected).toBe(false)
  })

  it('renders raw items with functions', () => {
    const { host } = mountVapor(Overflow, {
      data: createData('A', 'B'),
      maxCount: 1,
      renderRawItem: (item: any) => item.label,
      renderRawRest: (items: any[]) => `rest ${items.length}`,
    })
    expect(getRoot(host).textContent).toBe('Arest 1')
  })

  it('renders with slots, keeps their content and exposes the root', async () => {
    const { host, state, instance } = mountVapor(SlotsHost, { kind: 'item', data: createData('A', 'B', 'C'), itemKey: 'key', maxCount: 2 })
    const root = getRoot(host)
    expect(instance.overflow.nativeElement).toBe(root)
    expect(instance.input).toBe(root.querySelector('input'))
    const [, b] = getItems(root)
    const content = b.querySelector('b')!
    state.data = [{ key: 'B', label: 'B2' }, ...createData('C')]
    await nextTick()
    expect(getItems(root)[0]).toBe(b)
    expect(b.querySelector('b')).toBe(content)
    expect([content.textContent, content.title]).toEqual(['B2', '0'])
    expect(getExtra(root, 'rest')).toBeNull()
    expect(root.querySelector('input')!.value).toBe('2')
  })

  it('shows what fits', async () => {
    const onVisibleChange = vi.fn()
    const { host, state } = mountVapor(SlotsHost, { kind: 'item', data: createData('A', 'B', 'C'), itemKey: 'key', maxCount: 'responsive', onVisibleChange })
    const root = getRoot(host)
    await resize([root, 60])
    await resize([getItems(root), 25], [getExtra(root, 'rest')!, 20], [getExtra(root, 'suffix')!, 0])
    expect(getVisible(root)).toEqual(['A'])
    expect(getExtra(root, 'rest')!.textContent).toBe('B,C')
    expect(onVisibleChange).toHaveBeenLastCalledWith(0)
    await resize([root, 75])
    expect(getVisible(root)).toEqual(['A', 'B', 'C'])
    expect(getExtra(root, 'rest')!.getAttribute('aria-hidden')).toBe('true')

    state.data = createData('A', 'C')
    await resize([root, 50])
    expect(getVisible(root)).toEqual(['A', 'C'])
  })

  it('renders raw items with slots, inside and outside of an Overflow', async () => {
    const { host, state } = mountVapor(SlotsHost, { kind: 'raw', data: createData('A', 'B', 'C'), itemKey: 'key', maxCount: 'responsive' })
    const root = getRoot(host)
    await resize([root, 60])
    const items = Array.from(root.querySelectorAll('.raw'))
    await resize([items, 25], [root.querySelector('.raw-rest')!, 20])
    expect(items.map(item => item.getAttribute('aria-hidden'))).toEqual([null, 'true', 'true'])
    expect(root.querySelector('.raw-rest')!.className).toBe('vc-overflow-item vc-overflow-item-rest raw-rest')

    state.kind = 'none'
    await nextTick()
    expect(host.querySelector('.alone')!.className).toBe('alone')
  })
})
