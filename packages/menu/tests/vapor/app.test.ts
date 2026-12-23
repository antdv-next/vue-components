import { _rs } from '@v-c/resize-observer'
import createNode from '@v-c/util/dist/createNode'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, shallowReactive } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Menu from '../../src'
import Children from './Children.vue'
import Counter from './Counter.vue'

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!
const findAll = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector))
const texts = (selector: string) => findAll(selector).map(node => node.textContent!.trim())
const popups = () => findAll('.vc-menu-submenu-popup').filter(node => !node.closest('[style*="display: none"]'))

async function flush(ms = 40) {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, ms))
  await nextTick()
}

function press(target: HTMLElement, key: number) {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'which', { value: key })
  target.dispatchEvent(event)
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('menu in a plain Vapor app', () => {
  const items = () => [
    { key: 'a', label: 'A', extra: 'X', icon: 'i' },
    { type: 'divider' },
    { type: 'group', label: 'G', children: [{ key: 'g1', label: 'G1' }] },
    { key: 'sub', label: 'Sub', children: [{ key: 's1', label: 'S1' }, { key: 'deep', label: 'Deep', children: [{ key: 'd1', label: 'D1' }] }] },
    { key: 'off', label: 'Off', disabled: true },
  ]

  it('renders, updates and selects `items`', async () => {
    const onClick = vi.fn()
    const onSelect = vi.fn()
    const onOpenChange = vi.fn()
    const { host, state, instance } = mountVapor(Menu, { id: 'm', mode: 'inline', items: items(), onClick, onSelect, onOpenChange, class: 'mine' })
    const root = host.querySelector<HTMLElement>('ul')!
    expect(root.className).toBe('vc-menu vc-menu-root vc-menu-inline mine')
    expect(instance.list).toBe(root)
    expect(Array.from(root.children, node => node.getAttribute('role'))).toEqual(['menuitem', 'separator', 'presentation', 'none', 'menuitem'])
    expect(texts('.vc-menu-item-extra')).toEqual(['X'])
    // The hidden copy is for child elements only
    expect(host.querySelectorAll('li')).toHaveLength(6)

    find('.vc-menu-submenu-title').click()
    await flush()
    expect(onOpenChange).toHaveBeenCalledWith(['sub'])
    expect(find('#m-sub-popup').className).toContain('vc-menu vc-menu-sub vc-menu-inline')
    find('[data-menu-id="m-s1"]').click()
    await nextTick()
    expect(onClick.mock.calls[0]![0]).toMatchObject({ key: 's1', keyPath: ['sub', 's1'] })
    expect(onSelect.mock.calls[0]![0].selectedKeys).toEqual(['s1'])
    expect(find('.vc-menu-submenu').className).toContain('vc-menu-submenu-selected')
    expect(find('[data-menu-id="m-s1"]').className).toBe('vc-menu-item vc-menu-item-selected')
    find('[data-menu-id="m-off"]').click()
    expect(onClick).toHaveBeenCalledTimes(1)

    expect(instance.findItem({ key: 'g1' }).textContent).toBe('G1')
    state.items = [{ key: 's1', label: 'moved' }]
    state.class = undefined
    await nextTick()
    expect(root.className).toBe('vc-menu vc-menu-root vc-menu-inline')
    expect(texts('.vc-menu-item-selected')).toEqual(['moved'])
  })

  it('keeps the components in the items when these are replaced, and unmounts them', async () => {
    const onGone = vi.fn()
    const text = shallowReactive({ value: 'n' })
    const label = () => createNode(Counter, () => ({ label: text.value, onGone }))
    const makeItems = () => ['a', 'b'].map(key => ({ key, label, extra: label }))
    const { state } = mountVapor(Menu, { mode: 'inline', items: makeItems() })
    const before = findAll('.counter')
    before.forEach(node => node.click())
    text.value = 'm'
    state.items = [...makeItems().reverse(), { key: 'c', label: 'c' }]
    state.selectedKeys = ['a']
    await nextTick()
    expect(texts('.vc-menu-item')).toEqual(['m1m1', 'm1m1', 'c'])
    expect(new Set(findAll('.counter'))).toEqual(new Set(before))
    expect(onGone).not.toHaveBeenCalled()
    state.items = makeItems().slice(1)
    await nextTick()
    expect(onGone).toHaveBeenCalledTimes(2)
  })

  it('opens popups, moves with the keyboard and collapses', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockImplementation(function (this: HTMLElement) {
      return this.closest('[style*="display: none"]') ? null : this.parentElement
    })
    const popupRender = vi.fn((node: any) => [document.createElement('hr'), node])
    const { state, instance, host } = mountVapor(Menu, { id: 'm', items: items(), triggerSubMenuAction: 'click', popupRender })
    await flush()
    instance.focus()
    expect(document.activeElement).toBe(find('[data-menu-id="m-a"]'))
    await nextTick()
    expect(texts('.vc-menu-item-active')).toEqual(['AX'])

    press(document.activeElement as HTMLElement, 40)
    press(document.activeElement as HTMLElement, 40)
    await flush()
    expect(document.activeElement).toBe(find('[data-menu-id="m-sub"]'))
    press(document.activeElement as HTMLElement, 39)
    await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('[data-menu-id="m-s1"]')))
    expect(popups()).toHaveLength(1)
    expect(popups()[0]!.querySelector('hr')).toBeTruthy()
    expect(popupRender.mock.calls[0]).toMatchObject([{}, { item: { title: 'Sub' }, keys: ['sub'] }])

    state.mode = 'inline'
    await flush()
    expect(host.querySelector('.vc-menu-root')!.className).toContain('vc-menu-inline')
    find('.vc-menu-root > .vc-menu-submenu > .vc-menu-submenu-title').click()
    await flush()
    expect(host.querySelectorAll('.vc-menu-sub.vc-menu-inline > li')).toHaveLength(2)
    state.inlineCollapsed = true
    await flush(400)
    expect(host.querySelector('.vc-menu-root')!.className).toContain('vc-menu-inline-collapsed')
    expect(find('.vc-menu-root > .vc-menu-submenu > .vc-menu-submenu-title').getAttribute('aria-expanded')).toBe('false')
  })

  it('moves what does not fit into a popup', async () => {
    const { host } = mountVapor(Menu, {
      mode: 'horizontal',
      triggerSubMenuAction: 'click',
      items: [0, 1, 2, 3].map(i => ({ key: `${i}`, label: () => createNode(Counter, () => ({ label: `item${i}:` })) })),
      overflowedIndicator: () => document.createElement('hr'),
    })
    const root = host.querySelector<HTMLElement>('ul')!
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(130)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(40)
    _rs?.([root, ...root.children].map(target => ({ target }) as ResizeObserverEntry))
    await flush()
    expect(texts('.vc-menu-overflow-item:not([aria-hidden])')).toEqual(['item0:0', 'item1:0', ''])
    expect(find('.vc-menu-overflow-item-rest hr')).toBeTruthy()
    find('.vc-menu-overflow-item-rest .vc-menu-submenu-title').click()
    await vi.waitFor(() => expect(popups()).toHaveLength(1))
    expect(texts('.vc-menu-submenu-popup li')).toEqual(['item2:0', 'item3:0'])
  })

  it('copies a DOM node that is shown in several places', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const icon = document.createElement('svg')
    const { host } = mountVapor(Menu, { items: [{ key: 'a', label: 'a' }, { key: 'b', label: 'b' }], itemIcon: icon })
    expect(host.querySelectorAll('.vc-menu-item > svg')).toHaveLength(2)
    expect(host.querySelector('svg')).toBe(icon)
    expect(error.mock.calls[0]![0]).toContain('shown in several places')
  })
})

describe('child elements in a plain Vapor app', () => {
  const ids = (selector = '[data-menu-id]') => findAll(selector).map(node => node.dataset.menuId!.replace('m-', ''))

  it('are found by a static `key`, or by `eventKey`', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const onClick = vi.fn()
    const { state, host } = mountVapor(Children, {
      keys: ['x', 'y'],
      options: { id: 'm', mode: 'inline', openKeys: ['sub'], selectedKeys: ['y'], onClick },
    })
    await flush()
    expect(ids()).toEqual(['first', 'sub', 'x', 'y', 'off'])
    expect(host.querySelector('[key], [event-key], [eventkey]')).toBeNull()
    expect(find('.vc-menu-submenu').className).toContain('vc-menu-submenu-selected')
    expect(find('[data-menu-id="m-first"]').title).toBe('tip')
    find('[data-menu-id="m-x"]').click()
    expect(onClick.mock.calls[0]![0]).toMatchObject({ key: 'x', keyPath: ['sub', 'x'] })

    const counter = find('.counter')
    counter.click()
    state.keys = ['z', 'x']
    state.extra = true
    state.options = { ...state.options, openKeys: ['sub', 'deep'], selectedKeys: ['deepest'] }
    await flush()
    expect(ids()).toEqual(['first', 'sub', 'z', 'x', 'deep', 'deepest', 'off'])
    expect(findAll('.vc-menu-submenu-selected')).toHaveLength(2)
    expect(find('.counter')).toBe(counter)
    expect(counter.textContent).toBe('first1')
    expect(error).not.toHaveBeenCalled()

    state.extra = false
    state.noKey = true
    await flush()
    expect(ids().filter(id => id.startsWith('tmp_key'))).toHaveLength(1)
    expect(findAll('.vc-menu-submenu-selected')).toHaveLength(0)
    expect(error).toHaveBeenCalledTimes(1)
    expect(error.mock.calls[0]![0]).toContain('MenuItem should not leave undefined `key`')
  })

  it('open in popups, and are the first to be active', async () => {
    mountVapor(Children, { keys: ['x'], extra: true, options: { id: 'm', triggerSubMenuAction: 'click', defaultActiveFirst: true } })
    await flush()
    expect(ids('.vc-menu-item-active')).toEqual(['first'])
    find('.vc-menu-submenu-title').click()
    await vi.waitFor(() => expect(popups()).toHaveLength(1))
    expect(texts('.vc-menu-submenu-popup .vc-menu-item')).toEqual(['x'])
    popups()[0]!.querySelector<HTMLElement>('.vc-menu-submenu-title')!.click()
    await vi.waitFor(() => expect(popups()).toHaveLength(2))
    expect(texts('.vc-menu-submenu-popup .vc-menu-item')).toEqual(['x', 'deepest'])
  })

  it('stay in a horizontal menu, with a warning', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { state } = mountVapor(Children, { keys: ['x'], options: { id: 'm', mode: 'horizontal', disabledOverflow: true } })
    await flush()
    expect(error).not.toHaveBeenCalled()
    state.options = { id: 'm', mode: 'horizontal' }
    await flush()
    expect(ids()).toEqual(['first', 'sub', 'off'])
    expect(find('.vc-menu-overflow-item-rest')).toBeNull()

    mountVapor(Children, { keys: ['x'], options: { mode: 'horizontal' } })
    await flush()
    expect(error.mock.calls.map(([message]) => message)).toEqual([expect.stringContaining('horizontal Menu')])
  })
})
