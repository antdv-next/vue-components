import createNode from '@v-c/util/dist/createNode'
import { resetWarned } from '@v-c/util/dist/warning'
import { describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, shallowReactive } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Collapse, { Panel } from '../../src'
import Counter from './Counter.vue'

describe('collapse in a plain Vapor app', () => {
  it('toggles panels, and mounts their content when they open first', async () => {
    const onChange = vi.fn()
    const { host, state, instance } = mountVapor(Collapse, {
      'items': [
        { key: 'a', label: 'A', children: 'a', extra: 'E' },
        { key: 'b', label: 'B', children: ['b', document.createElement('i')] },
        { key: 'c', label: 'C', children: 'c', forceRender: true },
      ],
      onChange,
      'data-x': 1,
    })
    const headers = Array.from(host.querySelectorAll<HTMLElement>('.vc-collapse-header'))
    const panels = () => Array.from(host.querySelectorAll<HTMLElement>('.vc-collapse-panel'), el => [el.textContent, el.style.display])
    expect(instance.ref).toBe(host.firstElementChild)
    expect(instance.ref.getAttribute('data-x')).toBe('1')
    expect(panels()).toEqual([['c', 'none']])

    headers[1]!.click()
    await nextTick()
    expect(panels()).toEqual([['b', ''], ['c', 'none']])
    expect(host.querySelector('.vc-collapse-body i')).toBeTruthy()
    headers[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))
    await nextTick()
    expect(onChange.mock.calls.map(([keys]) => [...keys])).toEqual([['b'], ['b', 'a']])

    state.accordion = true
    state.activeKey = 'c'
    await nextTick()
    expect(host.firstElementChild!.getAttribute('role')).toBe('tablist')
    expect(Array.from(host.querySelectorAll('[aria-expanded]'), el => el.getAttribute('aria-expanded'))).toEqual(['false', 'false', 'true'])
    delete state['data-x']
    state['aria-label'] = 'L'
    await nextTick()
    expect(Array.from(instance.ref.attributes, (attr: any) => attr.name)).toEqual(['class', 'role', 'aria-label'])
  })

  it('keeps what is in the panels when one of them is toggled, or the items are replaced', async () => {
    const onGone = vi.fn()
    const text = shallowReactive({ value: 'n' })
    const content = () => createNode(Counter, () => ({ label: text.value, onGone }))
    const header = () => createNode(Counter, () => ({ label: 'h' }))
    const items = () => [{ key: 'a', label: header, extra: content, children: content }, { key: 'b', label: 'B', children: 'b' }]
    const { host, state } = mountVapor(Collapse, { items: items(), defaultActiveKey: 'a' })
    const counters = () => Array.from(host.querySelectorAll<HTMLElement>('.counter'))
    const before = counters()
    before.forEach(el => el.click())
    host.querySelectorAll<HTMLElement>('.vc-collapse-header')[1]!.click()
    await nextTick()
    state.items = [...items(), { key: 'c', label: 'C' }]
    state.styles = { body: { color: 'red' } }
    text.value = 'm'
    await nextTick()
    expect(host.querySelectorAll('.vc-collapse-item')).toHaveLength(3)
    expect(counters().map(el => el.textContent!.trim())).toEqual(['h1', 'm1', 'm1'])
    expect(counters()).toEqual(before)
    expect(onGone).not.toHaveBeenCalled()

    state.items = items().slice(1)
    await nextTick()
    expect(onGone).toHaveBeenCalledTimes(2)
  })

  it('gives the props to `expandIcon`, and keeps the element around it', async () => {
    const expandIcon = vi.fn((panel: any) => {
      if (panel.header === 'C')
        return null
      const icon = document.createElement('b')
      icon.textContent = `${panel.panelKey}${!!panel.isActive}`
      return icon
    })
    const { host, state } = mountVapor(Collapse, { items: [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }, { key: 'c', label: 'C' }], expandIcon })
    const icons = () => Array.from(host.querySelectorAll('.vc-collapse-expand-icon'))
    const [first] = icons()
    expect(icons().map(el => el.innerHTML.replace(/<!--.*?-->/g, ''))).toEqual(['<b>afalse</b>', '<b>bfalse</b>'])
    expect(expandIcon).toHaveBeenCalledTimes(3)
    host.querySelector<HTMLElement>('.vc-collapse-header')!.click()
    await nextTick()
    expect(expandIcon).toHaveBeenCalledTimes(4)
    expect(icons().map(el => el.textContent)).toEqual(['atrue', 'bfalse'])
    expect(icons()[0]).toBe(first)

    // A component follows `isActive` itself, and is not mounted again
    state.expandIcon = (panel: any) => createNode(Counter, () => ({ label: String(!!panel.isActive) }))
    await nextTick()
    const counter = host.querySelector<HTMLElement>('.counter')!
    counter.click()
    host.querySelector<HTMLElement>('.vc-collapse-header')!.click()
    await nextTick()
    expect(counter.isConnected).toBe(true)
    expect(counter.textContent!.trim()).toBe('false1')
    expect(icons()).toHaveLength(3)

    state.items = [{ key: 'a', label: 'A', showArrow: false }]
    await nextTick()
    expect(icons()).toHaveLength(0)
  })

  it('updates items that change in place', async () => {
    const items = reactive([{ key: 'a', label: 'A', children: ['a'] }])
    const { host } = mountVapor(Collapse, { items, defaultActiveKey: 'a' })
    items[0]!.label = 'A2'
    items[0]!.children.push('b')
    await nextTick()
    expect(host.querySelector('.vc-collapse-title')!.textContent).toBe('A2')
    expect(host.querySelector('.vc-collapse-body')!.textContent).toBe('ab')
    items.push({ key: 'b', label: 'B', children: [] })
    await nextTick()
    expect(host.querySelectorAll('.vc-collapse-item')).toHaveLength(2)
  })

  it('removes the content with destroyOnHidden, with the motion', async () => {
    const onGone = vi.fn()
    const log: string[] = []
    const { host } = mountVapor(Collapse, {
      items: [{ key: 'a', label: 'A', children: () => createNode(Counter, () => ({ label: 'c', onGone })) }],
      defaultActiveKey: 'a',
      destroyOnHidden: true,
      openMotion: { name: 'fold', onBeforeEnter: () => log.push('before-enter'), onAfterLeave: () => log.push('after-leave') },
    })
    const header = host.querySelector<HTMLElement>('.vc-collapse-header')!
    const panel = () => host.querySelector('.vc-collapse-panel')
    expect(panel()!.className).not.toContain('fold')
    header.click()
    await nextTick()
    expect(panel()!.className).toContain('fold-leave-active')
    await vi.waitFor(() => expect(panel()).toBeNull())
    expect(onGone).toHaveBeenCalledTimes(1)
    header.click()
    await nextTick()
    expect(panel()!.className).toContain('fold-enter-active')
    expect(panel()!.textContent!.trim()).toBe('c0')
    expect(log).toEqual(['after-leave', 'before-enter'])
  })

  it('renders a panel on its own, and warns about child elements', async () => {
    const onItemClick = vi.fn()
    const { host, state, instance } = mountVapor(Panel, { prefixCls: 'p', panelKey: 'k', header: 'H', children: 'c', onItemClick })
    expect(instance.ref).toBe(host.firstElementChild)
    host.querySelector<HTMLElement>('.p-header')!.click()
    expect(onItemClick).toHaveBeenCalledWith('k')
    state.isActive = true
    await nextTick()
    expect(host.querySelector('.p-body')!.textContent).toBe('c')

    resetWarned()
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { host: other } = mountVapor(Collapse, {}, { default: () => document.createElement('p') })
    expect(other.querySelector('.vc-collapse')!.children).toHaveLength(0)
    expect(error).toHaveBeenCalledTimes(1)
    expect(error.mock.calls[0]![0]).toContain('Use `items`')
    error.mockRestore()
  })
})
