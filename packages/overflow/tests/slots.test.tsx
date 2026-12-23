// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, reactive } from 'vue'
import SlotsHost from './SlotsHost.vue'
import { getExtra, getItems, getVisible, resize } from './util'

const createData = (...labels: string[]) => labels.map(label => ({ key: label, label }))
const getTexts = (elements: Element[]) => elements.map(element => element.textContent!.trim())

let wrapper: ReturnType<typeof mount>

function render(props: Record<string, any>) {
  const state = reactive({ itemKey: 'key', ...props })
  wrapper = mount(defineComponent(() => () => <SlotsHost {...state as any} />), { attachTo: document.body })
  return { state: state as Record<string, any>, root: document.querySelector<HTMLElement>('.vc-overflow')! }
}

afterEach(() => wrapper.unmount())

describe('overflow slots of a template', () => {
  it('renders the items and the rest', async () => {
    const { root, state } = render({ kind: 'item', data: createData('A', 'B', 'C'), maxCount: 2, prefix: 'P' })
    expect(getTexts(Array.from(root.children))).toEqual(['P', 'A', 'B', 'C', '', 'end'])
    expect(getExtra(root, 'rest')!.querySelector('u')!.textContent).toBe('C')

    const [a, b] = getItems(root).map(item => item.querySelector('b')!)
    const input = root.querySelector('input')!
    // The content is updated and not created again, also with other objects and at another index
    state.data = [{ key: 'B', label: 'B2' }, { key: 'A', label: 'A2' }, ...createData('C', 'D')]
    await nextTick()
    expect(getItems(root).map(item => item.querySelector('b'))).toEqual([b, a])
    expect([b.textContent, b.title, a.textContent, a.title]).toEqual(['B2', '0', 'A2', '1'])
    expect(getExtra(root, 'rest')!.textContent).toBe('C,D')
    expect(root.querySelector('input')).toBe(input)
    expect(input.value).toBe('4')

    state.prefix = 'Q'
    await nextTick()
    expect(getExtra(root, 'prefix')!.textContent).toBe('Q')
    state.prefix = undefined
    await nextTick()
    expect(getExtra(root, 'prefix')).toBeNull()
  })

  it('renders raw items and a raw rest', async () => {
    const { root, state } = render({ kind: 'raw', data: createData('A', 'B', 'C'), maxCount: 2 })
    const items = Array.from(root.querySelectorAll<HTMLElement>('.raw'))
    expect(getTexts(items)).toEqual(['A', 'B'])
    expect(items[0].className).toBe('vc-overflow-item raw')
    expect([items[0].style.color, items[0].style.opacity]).toEqual(['red', '1'])
    expect(root.querySelector('.raw-rest')!.className).toBe('vc-overflow-item vc-overflow-item-rest raw-rest')
    expect(root.querySelector('.raw-rest')!.textContent!.trim()).toBe('1')

    state.data = createData('B', 'C', 'D', 'E')
    await nextTick()
    const next = Array.from(root.querySelectorAll<HTMLElement>('.raw'))
    expect(getTexts(next)).toEqual(['B', 'C'])
    expect(next[0]).toBe(items[1])
    expect(next[0].title).toBe('0')
    expect(root.querySelector('.raw-rest')!.textContent!.trim()).toBe('2')
  })

  it('measures raw items', async () => {
    const onVisibleChange = vi.fn()
    const { root } = render({ kind: 'raw', data: createData('A', 'B', 'C'), maxCount: 'responsive', onVisibleChange })
    await resize([root, 60])
    const items = Array.from(root.querySelectorAll('.raw'))
    const rest = root.querySelector('.raw-rest')!
    await resize([items, 25], [rest, 20])
    expect(items.map(item => item.getAttribute('aria-hidden'))).toEqual([null, 'true', 'true'])
    expect(rest.textContent!.trim()).toBe('2')
    expect(onVisibleChange).toHaveBeenLastCalledWith(0)
  })

  it('passes the arguments of a render function to a slot of its name', async () => {
    const { root, state } = render({ kind: 'function', data: ['a', 'b', 'c'], maxCount: 1, itemKey: undefined })
    expect(getVisible(root)).toEqual(['a'])
    expect(getExtra(root, 'rest')!.innerHTML).toContain('<u>2</u>')
    state.data = ['x', 'y']
    await nextTick()
    expect(getVisible(root)).toEqual(['x'])
    expect(getExtra(root, 'rest')!.innerHTML).toContain('<u>1</u>')
  })

  it.each(['responsive', 1])('updates the props next to slots that stay the same (%s)', async (maxCount) => {
    const { root, state } = render({ kind: 'function', data: ['a'], itemKey: undefined, maxCount, prefix: 'P' })
    for (const prefix of ['P', 'Q', undefined, 'R']) {
      state.prefix = prefix
      await nextTick()
      expect(['prefix', 'suffix'].map(name => getExtra(root, name as any)?.textContent)).toEqual([prefix, prefix])
    }
  })

  it('renders Overflow.Item alone', () => {
    render({ kind: 'none', data: [] })
    const item = document.querySelector('.alone')!
    expect([item.tagName, item.className, item.getAttribute('title'), item.textContent!.trim()]).toEqual(['SPAN', 'alone', 't', 'alone'])
  })
})
