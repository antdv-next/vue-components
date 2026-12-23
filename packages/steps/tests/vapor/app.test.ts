import createNode from '@v-c/util/dist/createNode'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Steps from '../../src'
import Wrap from '../Wrap.vue'
import Host from './Host.vue'

function mountSteps(props: Record<string, any> = {}) {
  const { host, state } = mountVapor(Steps, { items: [{ title: 'A' }, { title: 'B' }, { title: 'C' }], ...props })
  const queryAll = (selector: string) => Array.from(host.querySelectorAll<HTMLElement>(selector))
  return {
    host,
    state,
    root: host.firstElementChild as HTMLElement,
    queryAll,
    items: () => queryAll('.vc-steps-item'),
    texts: (part: string) => queryAll(`.vc-steps-item-${part}`).map(el => el.textContent),
  }
}

describe('steps in a plain Vapor app', () => {
  it('renders and follows its state in place', async () => {
    const { items, texts, queryAll, state } = mountSteps({ current: 1 })
    expect(texts('title')).toEqual(['A', 'B', 'C'])
    expect(queryAll('.vc-steps-item-rail')).toHaveLength(2)
    const [first, second] = items()
    expect(second!.className).toBe('vc-steps-item vc-steps-item-process vc-steps-item-active')
    state.current = 0
    await nextTick()
    expect(first!.className).toBe('vc-steps-item vc-steps-item-process vc-steps-item-active')
    expect(second!.className).toBe('vc-steps-item vc-steps-item-wait')
    expect(items()[0]).toBe(first)

    state.items = [{ title: 'New', subTitle: 'sub', content: 0 }, { title: 'B', icon: 'x', disabled: true }]
    await nextTick()
    expect(texts('title')).toEqual(['New', 'B'])
    expect(texts('subtitle')).toEqual(['sub'])
    expect(texts('content')).toEqual(['0'])
    expect(items()[1]!.className).toBe('vc-steps-item vc-steps-item-wait vc-steps-item-custom vc-steps-item-disabled')
  })

  it('handles clicks and keys', async () => {
    const onChange = vi.fn()
    const onClick = vi.fn()
    const { items, state } = mountSteps({ onChange, items: [{ title: 'A' }, { title: 'B', onClick }, { title: 'C', disabled: true }] })
    expect(items().map(item => item.getAttribute('role'))).toEqual(['button', 'button', null])
    items().forEach(item => item.click())
    expect(onChange.mock.calls).toEqual([[1]])
    expect(onClick).toHaveBeenCalledTimes(1)
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    items()[1]!.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(onChange).toHaveBeenCalledTimes(2)

    state.onChange = undefined
    await nextTick()
    expect(items().map(item => item.getAttribute('role'))).toEqual([null, 'button', null])
  })

  it('renders text, DOM nodes and functions as content', async () => {
    const node = document.createElement('b')
    const { queryAll, texts, state } = mountSteps({ items: [{ title: node, content: () => 'from a function' }] })
    expect(queryAll('.vc-steps-item-title')[0]!.firstElementChild).toBe(node)
    expect(texts('content')).toEqual(['from a function'])
    state.items = [{ title: 'text', content: node }]
    await nextTick()
    expect(texts('title')).toEqual(['text'])
    expect(queryAll('.vc-steps-item-content')[0]!.firstElementChild).toBe(node)
  })

  it('keeps the content of a step when its status or the list changes', async () => {
    const create = vi.fn(() => document.createElement('b'))
    const { state, queryAll } = mountSteps({ items: [{ title: create, subTitle: create, content: create }, { title: create, description: create }] })
    const nodes = queryAll('b')
    expect(nodes).toHaveLength(5)
    state.current = 1
    await nextTick()
    state.items = state.items.map((item: any) => ({ ...item }))
    await nextTick()
    expect(queryAll('b')).toEqual(nodes)
    expect(create).toHaveBeenCalledTimes(5)
  })

  it('changes and removes attributes after mount', async () => {
    const { root, state, items } = mountSteps({ 'data-a': '1', 'class': 'x', 'style': { color: 'red' }, 'items': [{ 'title': 'A', 'data-b': '1', 'key': 'k' }] })
    expect(root.className).toBe('vc-steps vc-steps-horizontal vc-steps-title-horizontal x')
    expect(root.style.color).toBe('red')
    expect(items()[0]!.getAttributeNames().sort()).toEqual(['class', 'data-b'])
    Object.assign(state, { class: 'y', style: undefined, items: [{ title: 'A' }] })
    delete state['data-a']
    await nextTick()
    expect(root.className).toBe('vc-steps vc-steps-horizontal vc-steps-title-horizontal y')
    expect(root.style.color).toBe('')
    expect(root.hasAttribute('data-a')).toBe(false)
    expect(items()[0]!.hasAttribute('data-b')).toBe(false)
  })

  it('nests its render functions, and only runs them again for what they read', async () => {
    const iconRender = vi.fn((_node: any, { index, components: { Icon } }: any) => createNode(Icon, () => ({ class: 'mine' }), {
      default: () => document.createTextNode(String(index)),
    }))
    const itemWrapperRender = vi.fn((node: any) => [node, 'after'])
    const itemRender = vi.fn((node: any, info: any) => createNode(Wrap, () => ({ title: `${info.active}` }), { default: () => node }))
    const { queryAll, state, items } = mountSteps({
      iconRender,
      itemWrapperRender,
      itemRender,
      items: [{ title: 'A', classNames: { icon: 'own' } }, { title: 'B' }],
    })
    const icons = () => queryAll('section > .vc-steps-item > .vc-steps-item-wrapper > .vc-steps-item-icon.mine')
    expect(icons().map(icon => icon.textContent)).toEqual(['0', '1'])
    expect(icons()[0]!.className).toBe('vc-steps-item-icon own mine')
    expect(items().map(item => item.textContent)).toEqual(['0Aafter', '1Bafter'])
    expect(queryAll('section').map(section => section.title)).toEqual(['true', 'false'])

    const [first] = items()
    for (const render of [iconRender, itemWrapperRender, itemRender])
      render.mockClear()
    state.current = 1
    await nextTick()
    expect(queryAll('section').map(section => section.title)).toEqual(['false', 'true'])
    expect(items().map(item => item.classList.contains('vc-steps-item-active'))).toEqual([false, true])
    expect(items()[0]).toBe(first)
    for (const render of [iconRender, itemWrapperRender, itemRender])
      expect(render).not.toHaveBeenCalled()

    Object.assign(state, { iconRender: undefined, itemWrapperRender: undefined, itemRender: () => 'text' })
    await nextTick()
    expect(items()).toHaveLength(0)
    state.itemRender = undefined
    await nextTick()
    expect(items().map(item => item.textContent)).toEqual(['A', 'B'])
  })

  it('keeps the step, and its focus, when `itemRender` reads what stays the same', async () => {
    const infos: any[] = []
    const itemRender = vi.fn((node: any, { item }: any) => {
      infos.push(item)
      return createNode(Wrap, () => ({ title: item.content }), { default: () => node })
    })
    const { items, state } = mountSteps({
      itemRender,
      items: [{ title: 'A', description: 'a' }, { title: 'B', content: 'b' }],
      onChange: (next: number) => state.current = next,
    })
    expect(items().map(item => item.parentElement!.title)).toEqual(['a', 'b'])
    expect({ ...infos[1] }).toEqual({ title: 'B', content: 'b', status: 'wait' })
    expect('icon' in infos[1]).toBe(false)
    itemRender.mockClear()

    const [, second] = items()
    second!.focus()
    second!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await nextTick()
    expect(second!.className).toContain('vc-steps-item-process')
    expect(document.activeElement).toBe(second)
    expect(items()[1]).toBe(second)
    expect(itemRender).not.toHaveBeenCalled()
    expect(infos[1].status).toBe('process')

    state.items = [{ title: 'A' }, { title: 'B', content: 'changed' }]
    await nextTick()
    expect(items().map(item => item.parentElement!.title)).toEqual(['', 'changed'])
  })

  it('takes the context of its host, and unmounts', async () => {
    const { host, state } = mountVapor(Host, { show: true, reverse: true })
    const rails = () => Array.from(host.querySelectorAll('.vc-steps-item-rail')).map(rail => rail.className.split('-').at(-1))
    expect(rails()).toEqual(['finish', 'process'])
    state.reverse = false
    await nextTick()
    expect(rails()).toEqual(['process', 'wait'])
    state.show = false
    await nextTick()
    expect(host.querySelector('*')).toBeNull()
  })
})
