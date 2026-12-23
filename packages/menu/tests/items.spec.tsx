import { _rs } from '@v-c/resize-observer'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cloneVNode, h, nextTick, reactive, ref } from 'vue'
import { Item, MenuItemGroup, SubMenu } from '../src'
import Menu, { isVapor, wrapNode } from './util'

let wrapper: ReturnType<typeof mount> | undefined

/** Mounts from a render function, as a user does. */
function mountMenu(getProps: () => Record<string, any>) {
  wrapper = mount(() => h(Menu, getProps()), { attachTo: document.body })
  return wrapper
}

async function flush(ms = 40) {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, ms))
  await nextTick()
}

const root = () => document.querySelector<HTMLElement>('.vc-menu-root')!
function texts(selector: string, parent: ParentNode = document) {
  return Array.from(parent.querySelectorAll(selector), node => node.textContent)
}
const classes = (selector: string) => Array.from(document.querySelectorAll(selector), node => node.className)
function visible(selector: string) {
  return Array.from(document.querySelectorAll<HTMLElement>(selector))
    .filter(node => !node.closest('[style*="display: none"]'))
}

function click(element: Element) {
  element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('menu items', () => {
  const items = [
    { 'key': 'a', 'label': 'A', 'title': 'tip', 'data-x': 1 },
    { type: 'divider', key: 'd', class: 'line', style: { color: 'red' } },
    { type: 'group', key: 'g', label: 'Group', class: 'grp', children: [{ key: 'g1', label: 'G1', disabled: true }, null] },
    { key: 'sub', label: 'Sub', title: 'sub tip', class: 'cs', children: [{ key: 's1', label: 'S1', extra: 'X' }, { type: 'group', label: 'SG', children: [{ label: 'keyless' }] }] },
    { label: 'keyless', role: 'option' },
  ]

  it('renders every kind of item', async () => {
    mountMenu(() => ({ id: 'm', mode: 'inline', items, defaultOpenKeys: ['sub'], selectedKeys: ['s1'], class: 'mine', style: { width: '100px' }, tabindex: 3, direction: 'rtl', rootClass: 'rooted' }))
    await flush()

    expect(root().className).toBe('vc-menu vc-menu-root vc-menu-inline mine vc-menu-rtl rooted')
    expect(root().getAttribute('dir')).toBe('rtl')
    expect(root().tabIndex).toBe(3)
    expect(root().style.width).toBe('100px')

    const [item, divider, group, sub, last] = Array.from(root().children) as HTMLElement[]
    expect(item.className).toBe('vc-menu-item')
    expect(item.title).toBe('tip')
    expect(item.getAttribute('data-x')).toBe('1')
    expect(item.getAttribute('data-menu-id')).toBe('m-a')
    expect(item.style.paddingRight).toBe('24px')
    expect(item.tabIndex).toBe(-1)

    expect(divider.className).toBe('vc-menu-item-divider line')
    expect(divider.style.color).toBe('red')
    expect(divider.getAttribute('role')).toBe('separator')

    expect(group.className).toBe('vc-menu-item-group grp')
    expect(group.getAttribute('role')).toBe('presentation')
    expect(group.querySelector<HTMLElement>('.vc-menu-item-group-title')!.title).toBe('Group')
    const disabledItem = group.querySelector<HTMLElement>('.vc-menu-item-group-list > li')!
    expect(disabledItem.className).toBe('vc-menu-item vc-menu-item-disabled')
    expect(disabledItem.getAttribute('aria-disabled')).toBe('true')
    expect(disabledItem.hasAttribute('tabindex')).toBe(false)

    expect(sub.className).toBe('vc-menu-submenu vc-menu-submenu-inline cs vc-menu-submenu-open vc-menu-submenu-selected')
    const title = sub.querySelector<HTMLElement>('.vc-menu-submenu-title')!
    expect(title.title).toBe('sub tip')
    expect(title.getAttribute('aria-expanded')).toBe('true')
    expect(title.getAttribute('aria-controls')).toBe('m-sub-popup')
    const list = sub.querySelector('ul')!
    expect(list.id).toBe('m-sub-popup')
    expect(list.className).toBe('vc-menu vc-menu-rtl vc-menu-sub vc-menu-inline')
    const child = list.querySelector<HTMLElement>('.vc-menu-item')!
    expect(child.className).toBe('vc-menu-item vc-menu-item-selected')
    expect(child.style.paddingRight).toBe('48px')
    expect(texts('span', child)).toEqual(['S1', 'X'])
    expect(classes('.vc-menu-item-selected > span')).toEqual(['vc-menu-item-label', 'vc-menu-item-extra'])

    expect(last.getAttribute('data-menu-id')).toBe('m-tmp-4')
    expect(last.getAttribute('role')).toBe('option')
    expect(last.getAttribute('aria-selected')).toBe('false')
  })

  it('follows changed items, and keeps the elements of the others', async () => {
    const state = reactive({ items: [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }, { key: 'c', label: 'C', children: [{ key: 'c1', label: 'C1' }] }] as any[] })
    mountMenu(() => ({ mode: 'inline', items: state.items, defaultOpenKeys: ['c'], selectedKeys: ['new', 'c2'] }))
    await flush()
    const b = root().children[1]

    state.items = [
      { key: 'a', label: 'A!', disabled: true },
      { key: 'b', label: 'B' },
      { key: 'c', label: 'C!', children: [{ key: 'c1', label: 'C1' }, { key: 'c2', label: 'C2' }] },
      { key: 'new', label: 'New' },
    ]
    await flush()
    expect(texts('.vc-menu-root > li')).toEqual(['A!', 'B', 'C!C1C2', 'New'])
    expect(root().children[1]).toBe(b)
    expect(classes('.vc-menu-root > li')).toEqual([
      'vc-menu-item vc-menu-item-disabled',
      'vc-menu-item',
      'vc-menu-submenu vc-menu-submenu-inline vc-menu-submenu-open vc-menu-submenu-selected',
      'vc-menu-item vc-menu-item-selected',
    ])

    state.items = [state.items[1]]
    await flush()
    expect(texts('.vc-menu-root > li')).toEqual(['B'])
    // The path of a removed item is gone, so nothing contains `c2` any more
    state.items = [{ key: 'c', label: 'C', children: [{ key: 'x', label: 'X' }] }]
    await flush()
    expect(classes('.vc-menu-root > li')).toEqual(['vc-menu-submenu vc-menu-submenu-inline vc-menu-submenu-open'])
  })

  it('renders labels, extras and icons with functions', async () => {
    const onClick = vi.fn()
    const suffix = ref('!')
    mountMenu(() => ({
      mode: 'inline',
      onClick,
      items,
      openKeys: ['sub'],
      itemIcon: ({ isSelected }: any) => h('i', { class: 'icon' }, isSelected ? 'on' : 'off'),
      expandIcon: ({ isOpen, isSubMenu }: any) => h('i', { class: 'expand' }, `${isOpen}${isSubMenu}`),
      defaultSelectedKeys: ['a'],
      labelRender: (item: any) => item.key === 'a' || item.key === 'sub' || item.key === 'g' ? h('b', null, `${item.label}${suffix.value}`) : null,
      extraRender: (item: any) => item.key === 'a' ? h('em', null, 'extra') : null,
    }))
    await flush()
    expect(texts('b')).toEqual(['A!', 'Group!', 'Sub!'])
    expect(texts('.vc-menu-item-extra')).toEqual(['extra', 'X'])
    expect(texts('.expand')).toEqual(['truetrue'])
    expect(texts('.icon')).toEqual(['on', 'off', 'off', 'off', 'off'])

    suffix.value = '?'
    await flush()
    expect(texts('b')).toEqual(['A?', 'Group?', 'Sub?'])

    click(document.querySelector('[data-menu-id$="-s1"]')!)
    await flush()
    expect(texts('.icon')).toEqual(['off', 'off', 'on', 'off', 'off'])
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClick.mock.calls[0][0]).toMatchObject({ key: 's1', keyPath: ['sub', 's1'], itemData: { key: 's1', label: 'S1', extra: 'X' } })
  })
})

describe('menu selection', () => {
  const items = ['a', 'b', 'c'].map(key => ({ key, label: key, disabled: key === 'c' }))
  const selected = () => texts('.vc-menu-item-selected')

  it('selects one item, and tells about a second click', async () => {
    const onSelect = vi.fn()
    const onDeselect = vi.fn()
    mountMenu(() => ({ items, defaultSelectedKeys: ['a'], onSelect, onDeselect }))
    await flush()
    expect(selected()).toEqual(['a'])
    click(root().children[1])
    await flush()
    expect(selected()).toEqual(['b'])
    expect(onSelect.mock.calls[0][0]).toMatchObject({ key: 'b', selectedKeys: ['b'] })
    click(root().children[1])
    click(root().children[2])
    await flush()
    expect(selected()).toEqual(['b'])
    expect(onDeselect).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('selects several, and none when not selectable', async () => {
    const state = reactive({ multiple: true, selectable: true })
    const onDeselect = vi.fn()
    mountMenu(() => ({ items, onDeselect, ...state }))
    await flush()
    click(root().children[0])
    click(root().children[1])
    await flush()
    expect(selected()).toEqual(['a', 'b'])
    click(root().children[0])
    await flush()
    expect(selected()).toEqual(['b'])
    expect(onDeselect.mock.calls[0][0].selectedKeys).toEqual(['b'])

    state.selectable = false
    await flush()
    click(root().children[0])
    await flush()
    expect(selected()).toEqual(['b'])
  })

  it('marks the first item as active, and follows `activeKey`', async () => {
    const state = reactive<Record<string, any>>({ defaultActiveFirst: true })
    mountMenu(() => ({ items, ...state }))
    await flush()
    expect(texts('.vc-menu-item-active')).toEqual(['a'])
    state.activeKey = 'b'
    await flush()
    expect(texts('.vc-menu-item-active')).toEqual(['b'])
  })
})

describe('sub menu', () => {
  const items = [
    { key: 'a', label: 'A' },
    { key: 'sub', label: 'Sub', popupClassName: 'pop', children: [{ key: 's1', label: 'S1' }, { key: 'deep', label: 'Deep', children: [{ key: 'd1', label: 'D1' }] }] },
  ]
  const popups = () => visible('.vc-menu-submenu-popup')

  it('opens in a popup, and closes once an item was clicked', async () => {
    const onOpenChange = vi.fn()
    mountMenu(() => ({ id: 'm', items, onOpenChange, triggerSubMenuAction: 'click', rootClass: 'rooted', classes: { list: 'x' } }))
    await flush()
    expect(popups()).toHaveLength(0)

    click(document.querySelector('.vc-menu-submenu-title')!)
    await vi.waitFor(() => expect(popups()).toHaveLength(1))
    expect(onOpenChange.mock.calls).toEqual([[['sub']]])
    expect(popups()[0].className).toContain('vc-menu-submenu-popup pop rooted')
    const list = popups()[0].querySelector('ul')!
    expect(list.id).toBe('m-sub-popup')
    expect(list.className).toBe('vc-menu vc-menu-sub vc-menu-vertical')
    expect(texts(':scope > li', list)).toEqual(['S1', 'Deep'])

    click(list.querySelector('.vc-menu-submenu-title')!)
    await vi.waitFor(() => expect(popups()).toHaveLength(2))
    expect(classes('.vc-menu-root > .vc-menu-submenu')[0]).toContain('vc-menu-submenu-open')

    click(popups()[1].querySelector('.vc-menu-item')!)
    await flush()
    expect(onOpenChange).toHaveBeenLastCalledWith([])
    expect(classes('.vc-menu-root > .vc-menu-submenu')[0]).toBe('vc-menu-submenu vc-menu-submenu-vertical vc-menu-submenu-selected')
  })

  it('renders the popup with `popupRender`', async () => {
    const popupRender = vi.fn((node: any, { item, keys }: any) => wrapNode('section', { 'data-keys': keys.join(), 'data-title': item.title }, node))
    const openKeys = ref<string[]>([])
    mountMenu(() => ({ items, popupRender, openKeys: openKeys.value }))
    await flush()
    openKeys.value = ['sub']
    await vi.waitFor(() => expect(document.querySelectorAll('section')).toHaveLength(1))
    const section = document.querySelector('section')!
    expect(section.dataset).toMatchObject({ keys: 'sub', title: 'Sub' })
    expect(texts('ul > li', section)).toEqual(['S1', 'Deep'])
  })

  it('keeps the content of `popupRender` when another prop changes', async () => {
    const state = reactive({ selectedKeys: ['s1'] })
    mountMenu(() => ({ mode: 'vertical', items, openKeys: ['sub'], popupRender, ...state }))
    function popupRender(node: any) {
      return wrapNode('section', {}, node)
    }
    await flush()
    const section = document.querySelector('section')!
    expect(texts('.vc-menu-item-selected', section)).toEqual(['S1'])

    state.selectedKeys = []
    await flush()
    expect(document.querySelector('section')).toBe(section)
    expect(texts('.vc-menu-item-selected', section)).toEqual([])
  })

  it.each(['items', 'child elements'])('knows the parents of one of the %s that was moved', async (kind) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const sub = (key: string, children: any[]) => ({ key, label: key, children })
    const group = (key: string, children: any[]) => ({ type: 'group', key, label: key, children })
    const x = { key: 'x', label: 'x' }
    const y = { key: 'y', label: 'y' }
    const state = reactive({ items: [] as any[] })
    const toNodes = (list: any[]): any[] => list.map(({ type, key, label, children }) => type
      ? h(MenuItemGroup, { key, title: label }, () => toNodes(children))
      : children
        ? h(SubMenu, { key, eventKey: key, title: label }, () => toNodes(children))
        : h(Item, { key, eventKey: key }, () => label))
    wrapper = mount(() => kind === 'items'
      ? h(Menu, { mode: 'inline', selectedKeys: ['x'], items: state.items })
      : h(Menu, { mode: 'inline', selectedKeys: ['x'], openKeys: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'n'] }, () => toNodes(state.items)), { attachTo: document.body })

    for (const [list, parent] of [
      [[sub('a', [y]), sub('b', [x])], 'b'],
      [[sub('a', [y, x]), sub('b', [])], 'a'],
      [[sub('a', [y]), sub('n', [sub('n1', []), x])], 'n'],
      [[sub('c', [y]), sub('d', [group('g', [x])])], 'd'],
      [[sub('e', [x, y])], 'e'],
      [[sub('e', [group('g1', [x]), y])], 'e'],
      [[sub('e', [group('g2', [x]), y])], 'e'],
      [[x, sub('f', [y])], undefined],
      [[sub('f', [y, x])], 'f'],
    ] as const) {
      state.items = list as any
      await flush()
      expect(texts('.vc-menu-submenu-selected > .vc-menu-submenu-title')).toEqual(parent ? [parent] : [])
    }
    expect(warn).not.toHaveBeenCalled()

    state.items = [sub('f', [y, x]), sub('g', [x])]
    await flush()
    expect(warn).toHaveBeenCalledWith('Duplicated key \'x\' used in Menu by path [g > x]')
  })

  it('moves between the inline list and the popup with `inlineCollapsed`', async () => {
    const collapsed = ref(false)
    const onOpenChange = vi.fn()
    mountMenu(() => ({ items, mode: 'inline', inlineCollapsed: collapsed.value, defaultOpenKeys: ['sub'], onOpenChange, triggerSubMenuAction: 'click' }))
    await flush()
    expect(texts('.vc-menu-submenu .vc-menu-sub.vc-menu-inline > li')).toEqual(['S1', 'Deep'])

    collapsed.value = true
    await flush()
    expect(root().className).toBe('vc-menu vc-menu-root vc-menu-vertical vc-menu-inline-collapsed')
    expect(onOpenChange.mock.calls).toEqual([[[]]])
    // The inline list leaves first
    await vi.waitFor(() => expect(visible('.vc-menu-submenu .vc-menu-sub.vc-menu-inline')).toHaveLength(0))
    click(document.querySelector('.vc-menu-submenu-title')!)
    await vi.waitFor(() => expect(popups()).toHaveLength(1))

    collapsed.value = false
    // The popup leaves first
    await vi.waitFor(() => expect(visible('.vc-menu-submenu .vc-menu-sub.vc-menu-inline')).toHaveLength(1))
    expect(document.querySelector<HTMLElement>('.vc-menu-submenu-title')!.style.paddingLeft).toBe('24px')
  })

  it('gives `_internalRender*` the node, the props and the state', async () => {
    const renderItem = vi.fn((node: any, props: any, { selected }: any) => wrapNode('div', { 'class': 'item-wrap', 'data-key': props.eventKey, 'data-selected': selected }, node))
    const renderSubMenu = vi.fn((node: any, props: any, state: any) => wrapNode('div', { 'class': 'sub-wrap', 'data-key': props.eventKey, 'data-state': `${state.selected},${state.open},${state.active},${state.disabled}` }, node))
    mountMenu(() => ({
      items,
      mode: 'inline',
      defaultOpenKeys: ['sub'],
      _internalRenderMenuItem: renderItem,
      _internalRenderSubMenuItem: renderSubMenu,
    }))
    await flush()
    const dataset = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector), node => ({ ...node.dataset }))
    expect(dataset('.item-wrap')).toEqual([{ key: 'a', selected: 'false' }, { key: 's1', selected: 'false' }])
    expect(dataset('.sub-wrap')).toEqual([{ key: 'sub', state: 'false,true,false,false' }, { key: 'deep', state: 'false,false,false,false' }])
    click(document.querySelectorAll('.item-wrap > .vc-menu-item')[1])
    await flush()
    expect(dataset('.item-wrap')[1]).toEqual({ key: 's1', selected: 'true' })
    expect(dataset('.sub-wrap')[0].state).toBe('true,true,false,false')
    expect(texts('.item-wrap')).toEqual(['A', 'S1'])
  })

  // Only vnodes can be cloned
  it.skipIf(isVapor)('lets `_internalRender*` clone the node', async () => {
    mountMenu(() => ({
      items,
      mode: 'inline',
      defaultOpenKeys: ['sub'],
      _internalRenderMenuItem: (node: any) => cloneVNode(node, { 'class': 'cloned', 'data-cloned': 1 }),
      _internalRenderSubMenuItem: (node: any) => cloneVNode(node, { 'class': 'cloned', 'data-cloned': 1 }),
    }))
    await flush()
    expect(document.querySelectorAll('li.cloned[data-cloned="1"]')).toHaveLength(4)
  })

  it('runs the hooks of the motion once', async () => {
    const log: string[] = []
    const hooks = Object.fromEntries(['onBeforeEnter', 'onAfterEnter', 'onBeforeLeave', 'onAfterLeave'].map(name => [name, () => log.push(name)]))
    const openKeys = ref<string[]>([])
    const mode = ref('inline')
    wrapper = mount(() => h(Menu, { items, mode: mode.value as any, openKeys: openKeys.value, defaultMotions: { inline: { name: 'fold', css: false, ...hooks } } as any }), {
      attachTo: document.body,
      global: { stubs: { transition: false } },
    })
    await flush()
    openKeys.value = ['sub']
    await flush()
    expect(log).toEqual(['onBeforeEnter', 'onAfterEnter'])
    openKeys.value = []
    await flush()
    expect(log.slice(2)).toEqual(['onBeforeLeave', 'onAfterLeave'])
    expect(document.querySelectorAll('.vc-menu-submenu .vc-menu-sub.vc-menu-inline')).toHaveLength(1)
    // Gone for good once it has left because of the mode
    openKeys.value = ['sub']
    await flush()
    mode.value = 'vertical'
    await flush()
    expect(document.querySelectorAll('.vc-menu-submenu .vc-menu-sub.vc-menu-inline')).toHaveLength(0)
  })

  it('finds the element of an item', async () => {
    let menu: any
    wrapper = mount(() => h(Menu, { ref: (node: any) => (menu = node), items, mode: 'inline', openKeys: ['sub'] }), { attachTo: document.body })
    await flush()
    expect(menu.findItem({ key: 's1' }).textContent).toBe('S1')
    expect(menu.findItem({ key: 'nope' })).toBe(null)
    expect(menu.list).toBe(root())
  })
})

describe('child elements', () => {
  const children = () => [
    h(SubMenu, { key: 'sub', eventKey: 'sub', title: 'Sub' }, () => [h(Item, { key: 's1', eventKey: 's1' }, () => 'S1')]),
    h(Item, { key: 'a', eventKey: 'a' }, () => 'A'),
  ]

  // In Vapor a Virtual DOM parent passes the slots
  it.each(['_internalRenderMenuItem', '_internalRenderSubMenuItem', 'popupRender'])('stay with `%s`', async (name) => {
    const error = vi.fn()
    const state = reactive({ mode: 'inline' })
    wrapper = mount(() => h(Menu, { openKeys: ['sub'], [name]: (node: any) => node, ...state } as any, { default: children }), {
      attachTo: document.body,
      global: { config: { errorHandler: error } },
    })
    await flush()
    expect(visible('.vc-menu-item').map(node => node.textContent)).toEqual(['S1', 'A'])

    state.mode = 'vertical'
    await flush()
    expect(visible('.vc-menu-submenu-popup .vc-menu-item').map(node => node.textContent)).toEqual(['S1'])
    expect(error).not.toHaveBeenCalled()
  })
})

describe('horizontal menu', () => {
  const makeItems = () => [...[0, 1, 2, 3].map(i => ({ key: `${i}`, label: `item${i}` })), { key: 'sub', label: 'sub', children: [{ key: 'child', label: 'child' }] }] as any[]

  async function resize(width: number, itemWidth = 40) {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this === root() ? width : itemWidth
    })
    _rs?.([root(), ...root().children].map(target => ({ target }) as ResizeObserverEntry))
    await flush()
  }
  const items = () => Array.from(root().children).filter(node => !node.className.includes('-rest')) as HTMLElement[]
  const shown = () => items().filter(node => node.getAttribute('aria-hidden') !== 'true').map(node => node.textContent)
  const rest = () => root().querySelector<HTMLElement>('.vc-menu-overflow-item-rest')!

  it('moves what does not fit into a popup', async () => {
    const state = reactive({ items: makeItems(), selectedKeys: ['child'], overflowedIndicator: undefined as any })
    mountMenu(() => ({ id: 'm', mode: 'horizontal', triggerSubMenuAction: 'click', overflowedIndicatorPopupClassName: 'more', ...state }))
    await flush()
    expect(shown()).toEqual(['item0', 'item1', 'item2', 'item3', 'sub'])

    await resize(130)
    expect(shown()).toEqual(['item0', 'item1'])
    expect(rest().textContent).toBe('...')
    expect(rest().getAttribute('aria-hidden')).toBe(null)
    // The hidden one must not be found by its id
    expect(items().map(node => (node.querySelector('[data-menu-id]') ?? node).getAttribute('data-menu-id'))).toEqual(['m-0', 'm-1', null, null, null])
    // It contains the selected item
    expect(rest().className).toContain('vc-menu-submenu-selected')

    click(rest().querySelector('.vc-menu-submenu-title')!)
    await vi.waitFor(() => expect(visible('.vc-menu-submenu-popup')).toHaveLength(1))
    const popup = visible('.vc-menu-submenu-popup')[0]
    expect(popup.className).toContain('more')
    expect(texts('ul > li', popup)).toEqual(['item2', 'item3', 'sub'])
    expect(popup.querySelector('[data-menu-id="m-2"]')).toBeTruthy()

    state.overflowedIndicator = 'more'
    state.items = state.items.slice(1)
    await flush()
    expect(rest().textContent).toBe('more')
    expect(shown()).toEqual(['item1', 'item2'])
    expect(texts('ul > li', popup)).toEqual(['item3', 'sub'])

    await resize(400)
    expect(shown()).toEqual(['item1', 'item2', 'item3', 'sub'])
    expect(rest().getAttribute('aria-hidden')).toBe('true')
  })

  it('leaves the items alone with `disabledOverflow`', async () => {
    const state = reactive({ disabledOverflow: true, mode: 'horizontal' })
    mountMenu(() => ({ items: makeItems(), ...state }))
    await flush()
    expect(classes('.vc-menu-root > li')[0]).toBe('vc-menu-item')
    expect(rest()).toBe(null)

    state.disabledOverflow = false
    await flush()
    expect(classes('.vc-menu-root > li')[0]).toBe('vc-menu-overflow-item vc-menu-item')
    await resize(130)
    expect(shown()).toEqual(['item0', 'item1'])

    state.mode = 'inline'
    await flush()
    expect(classes('.vc-menu-root > li')).toEqual([...Array.from({ length: 4 }, () => 'vc-menu-item'), 'vc-menu-submenu vc-menu-submenu-inline'])
  })
})
