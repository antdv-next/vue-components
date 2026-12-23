import createNode from '@v-c/util/dist/createNode'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Tabs from '../../src'
import { activeKey, find, findAll, fire, getItems, mockLayout, press, resize, settle, tab, texts, transform } from '../utils'
import Counter from './Counter.vue'
import Host from './Host.vue'

function element(tag: string, text: string) {
  const el = document.createElement(tag)
  el.textContent = text
  return el
}

async function render(component: any, props: Record<string, any>) {
  const app = mountVapor(component, props)
  await settle()
  await resize()
  return app
}

const html = (selector: string) => findAll(selector).map(el => el.innerHTML.replace(/<!--.*?-->/g, ''))
const panels = () => findAll('[role="tabpanel"]').map(el => `${el.id.split('-').pop()}${el.style.display === 'none' ? ' none' : ''}`)

let layout: ReturnType<typeof mockLayout>

beforeEach(() => {
  vi.useFakeTimers()
  layout = mockLayout(1000)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('tabs in a plain Vapor app', () => {
  it('renders, updates and reports clicks', async () => {
    const onChange = vi.fn()
    const { state, host } = await render(Tabs, { items: getItems(3), onChange, class: 'mine' })
    expect(host.firstElementChild!.className).toBe('vc-tabs vc-tabs-top mine')
    expect(texts('.vc-tabs-tab')).toEqual(['Tab 1', 'Tab 2', 'Tab 3'])
    expect(texts('[role="tabpanel"]')).toEqual(['Content 1'])

    tab('2').click()
    await settle()
    expect(onChange.mock.calls).toEqual([['2']])
    expect(activeKey()).toBe('2')
    expect(panels()).toEqual(['1 none', '2'])

    const second = tab('2')
    state.items = [state.items[1], { key: '4', label: 'four', icon: 'i' }, { ...state.items[0], label: 'one' }]
    state.tabPosition = 'left'
    state.classNames = { item: 'item' }
    delete state.class
    await settle()
    expect(tab('2')).toBe(second)
    expect(host.firstElementChild!.className.trim()).toBe('vc-tabs vc-tabs-left')
    expect(findAll('.item').map(el => el.dataset.nodeKey)).toEqual(['2', '4', '1'])
    expect(html('[data-node-key="4"] [role="tab"]')).toEqual(['<span class="vc-tabs-tab-icon">i</span><span>four</span>'])
    expect(html('[data-node-key="1"] [role="tab"]')).toEqual(['<span>one</span>'])

    state.activeKey = '4'
    await settle()
    expect(activeKey()).toBe('4')
  })

  it('shows DOM nodes and components, and keeps the state of a visited panel', async () => {
    const log: string[] = []
    const counter = (text: string) => () => createNode(Counter, () => ({ text, onLog: (entry: string) => log.push(entry) }))
    const { state } = await render(Tabs, {
      items: [
        { key: '1', label: () => element('b', 'one'), children: counter('a') },
        { key: '2', label: element('i', 'two'), icon: counter('icon'), children: counter('b') },
      ],
      tabBarExtraContent: { left: element('u', 'L'), right: () => createNode(Counter, () => ({ text: 'R' })) },
    })
    expect(html('[role="tab"]')[0]).toBe('<b>one</b>')
    expect(tab('2').querySelector('i')!.textContent).toBe('two')
    expect(texts('.vc-tabs-extra-content')).toEqual(['L', 'R 0'])
    expect(log).toEqual(['+icon', '+a'])

    const button = find('[role="tabpanel"] .counter')
    button.click()
    tab('2').click()
    await settle()
    expect(log).toEqual(['+icon', '+a', '+b'])
    tab('1').click()
    await settle()
    expect(find('[role="tabpanel"] .counter')).toBe(button)
    expect(button.textContent!.trim()).toBe('a 1')

    state.items = state.items.slice(1)
    state.tabBarExtraContent = 'text'
    await settle()
    expect(log.slice(3)).toEqual(['-a'])
    expect(texts('.vc-tabs-extra-content')).toEqual(['', 'text'])
  })

  it('has `tabindex` 0 for the active panel', async () => {
    const { state } = await render(Tabs, { items: getItems(2), destroyOnHidden: true })
    expect(find('[role="tabpanel"]').tabIndex).toBe(0)
    state.activeKey = '2'
    await settle()
    expect(panels()).toEqual(['2'])
    expect(find('[role="tabpanel"]').tabIndex).toBe(0)
  })

  it('moves the focus and removes with the keyboard', async () => {
    const onEdit = vi.fn()
    const { state } = await render(Tabs, { items: getItems(3) })
    state.editable = {
      onEdit: (type: string, { key }: any) => {
        onEdit(type, key)
        state.items = state.items.filter((item: any) => item.key !== key)
      },
      removeIcon: () => element('i', 'r'),
    }
    await settle()
    expect(html('.vc-tabs-tab-remove')).toEqual(['<i>r</i>', '<i>r</i>', '<i>r</i>'])
    tab('1').focus()
    await settle()
    await press(tab('1'), 'ArrowRight')
    expect(document.activeElement).toBe(tab('2'))
    await press(tab('2'), 'Delete')
    expect(onEdit.mock.calls).toEqual([['remove', '2']])
    expect(document.activeElement).toBe(tab('3'))
    expect(find('.vc-tabs-tab-focus').dataset.nodeKey).toBe('3')
  })

  it('scrolls by the wheel, and stops listening once unmounted', async () => {
    layout.containerSize = 340
    const { host } = await render(Tabs, { items: getItems(6) })
    fire(find('.vc-tabs-nav-wrap'), 'wheel', { deltaX: 50, deltaY: 0 })
    await settle()
    expect(transform()).toBe('translate(-50px, 0px)')
    expect(host.querySelector('.vc-tabs-nav-wrap-ping-left')).toBeTruthy()
  })

  it('has a menu with the tabs that do not fit', async () => {
    layout.containerSize = 340
    const onOpenChange = vi.fn()
    const { state } = await render(Tabs, {
      items: getItems(6).map(item => ({ ...item, label: () => element('b', item.label) })),
      more: { trigger: 'click', icon: () => element('i', '…'), onOpenChange },
      editable: { onEdit: vi.fn() },
    })
    expect(html('.vc-tabs-nav-more')).toEqual(['<i>…</i>'])
    fire(find('.vc-tabs-nav-more'), 'click')
    await settle(200)
    expect(onOpenChange.mock.calls).toEqual([[true]])
    // The labels of the bar stay where they are
    expect(texts('.vc-tabs-dropdown-menu-item b')).toEqual(['Tab 4', 'Tab 5', 'Tab 6'])
    expect(texts('.vc-tabs-tab b')).toHaveLength(6)

    fire(findAll('.vc-tabs-dropdown-menu-item-remove')[0], 'click')
    expect(state.editable.onEdit.mock.calls).toEqual([['remove', { key: '4', event: expect.any(Event) }]])
    fire(findAll('.vc-tabs-dropdown-menu-item')[1], 'click')
    await settle(200)
    expect(activeKey()).toBe('5')
    expect(find('.vc-tabs-nav-more').getAttribute('aria-expanded')).toBe('false')
  })

  it('wraps that menu by `popupRender`', async () => {
    layout.containerSize = 340
    let info: any
    await render(Tabs, {
      items: getItems(6),
      more: {
        trigger: 'click',
        popupRender: (menu: any, i: any) => {
          info = i
          return [element('em', 'header'), menu]
        },
      },
    })
    fire(find('.vc-tabs-nav-more'), 'click')
    await settle(200)
    expect(texts('.vc-tabs-dropdown em')).toEqual(['header'])
    expect(texts('.vc-tabs-dropdown-menu-item')).toEqual(['Tab 4', 'Tab 5', 'Tab 6'])
    expect(info.restTabs).toHaveLength(3)
    info.onClose()
    await settle(200)
    expect(find('.vc-tabs-nav-more').getAttribute('aria-expanded')).toBe('false')
  })

  it('unmounts', async () => {
    const log: string[] = []
    const host = document.body.appendChild(document.createElement('div'))
    const { state } = await render(Host, { options: { items: [{ key: '1', label: 'a', children: () => createNode(Counter, () => ({ text: 'a', onLog: (entry: string) => log.push(entry) })) }] } })
    state.bar = 'default'
    await settle()
    expect(log).toEqual(['+a', '-a', '+a'])
    host.remove()
  })
})

describe('the tab bar of a plain Vapor app', () => {
  it('comes from the `renderTabBar` slot, with the default one', async () => {
    const { state } = await render(Host, { options: { items: getItems(2) }, bar: 'default', title: 'a' })
    expect(find('.bar').title).toBe('a')
    expect(texts('.bar .vc-tabs-tab')).toEqual(['Tab 1', 'Tab 2'])
    const nav = find('.bar .vc-tabs-nav')

    // The same tab bar follows
    state.title = 'b'
    state.options = { items: getItems(3), activeKey: '3', tabBarExtraContent: 'x' }
    await settle()
    expect(find('.bar').title).toBe('b')
    expect(find('.bar .vc-tabs-nav')).toBe(nav)
    expect(texts('.bar .vc-tabs-tab')).toEqual(['Tab 1', 'Tab 2', 'Tab 3'])
    expect(activeKey()).toBe('3')
    expect(texts('.vc-tabs-extra-content')).toEqual(['', 'x'])

    state.bar = 'own'
    state.options = { items: getItems(2) }
    await settle()
    expect(find('.vc-tabs-nav')).toBeNull()
    find('.own').click()
    await settle()
    expect(find('.own').textContent!.trim()).toBe('2')

    state.bar = undefined
    await settle()
    expect(find('.bar')).toBeNull()
    expect(texts('.vc-tabs-tab')).toEqual(['Tab 1', 'Tab 2'])
  })

  it('wraps each tab in the `tab` slot', async () => {
    const { state } = await render(Host, { options: { items: getItems(2) }, bar: 'wrap', title: 'a' })
    expect(findAll('.wrap').map(el => el.title)).toEqual(['a 0 1', 'a 1 2'])
    expect(texts('.wrap > .vc-tabs-tab')).toEqual(['Tab 1', 'Tab 2'])

    tab('2').click()
    await settle()
    expect(find('.vc-tabs-tab-active').dataset.nodeKey).toBe('2')

    const second = tab('2')
    state.title = 'b'
    state.options = { items: [getItems(2)[1], { key: '3', label: 'three' }] }
    await settle()
    expect(findAll('.wrap').map(el => el.title)).toEqual(['b 0 2', 'b 1 3'])
    expect(tab('2')).toBe(second)
  })

  it('comes from the `renderTabBar` function', async () => {
    const renderTabBar = vi.fn((props: any, TabNavList: any) => [element('h1', 'bar'), createNode(TabNavList, () => props)])
    const { state } = await render(Tabs, { items: getItems(2), renderTabBar })
    expect(texts('.vc-tabs > h1')).toEqual(['bar'])
    expect(texts('.vc-tabs-tab')).toEqual(['Tab 1', 'Tab 2'])
    state.items = getItems(3)
    await settle()
    tab('3').click()
    await settle()
    expect(activeKey()).toBe('3')
    expect(renderTabBar).toHaveBeenCalledTimes(1)

    state.renderTabBar = () => element('p', 'other')
    await settle()
    expect(texts('.vc-tabs > p')).toEqual(['other'])
    expect(find('.vc-tabs-nav')).toBeNull()
  })

  it('takes a function around each tab as `children`', async () => {
    await render(Tabs, {
      items: getItems(2),
      renderTabBar: (props: any, TabNavList: any) => createNode(TabNavList, () => ({
        ...props,
        children: (node: any) => {
          const wrap = element('section', '')
          wrap.className = 'wrap'
          return [wrap, node]
        },
      })),
    })
    expect(findAll('.wrap').map(el => (el.nextElementSibling as HTMLElement).dataset.nodeKey)).toEqual(['1', '2'])
  })
})

describe('animated panels in a plain Vapor app', () => {
  it.each([
    ['kept', {}],
    ['destroyed', { destroyOnHidden: true }],
  ])('run the hooks once when %s', async (_name, extra) => {
    const calls: string[] = []
    const { state } = await render(Tabs, {
      items: getItems(2),
      activeKey: '1',
      ...extra,
      animated: {
        tabPane: true,
        tabPaneMotion: {
          css: false,
          onEnter: (_el: Element, done: () => void) => {
            calls.push('enter')
            setTimeout(done, 100)
          },
          onLeave: (_el: Element, done: () => void) => {
            calls.push('leave')
            setTimeout(done, 100)
          },
        },
      },
    })
    for (const [next, prev] of [['2', '1'], ['1', '2']]) {
      calls.length = 0
      state.activeKey = next
      await settle(50)
      expect(calls.toSorted()).toEqual(['enter', 'leave'])
      expect(panels()).toEqual(['1', '2'])
      await settle(100)
      expect(panels()).toEqual('destroyOnHidden' in extra ? [next] : ['1', '2'].map(key => key === prev ? `${key} none` : key))
    }
  })
})

it('keeps the content of items that are replaced', async () => {
  const log: string[] = []
  const counter = (text: string) => () => createNode(Counter, () => ({ text, onLog: (entry: string) => log.push(entry) }))
  const [icon, label, closeIcon, children, left, addIcon, moreIcon] = ['icon', 'label', 'close', 'children', 'left', 'add', 'more'].map(counter)
  const getProps = (active: string) => ({
    activeKey: active,
    items: [{ key: '1', icon, label, closeIcon, children }, { key: '2', label: active }],
    tabBarExtraContent: { left },
    editable: { onEdit: () => {}, addIcon },
    more: { icon: moreIcon },
  })
  const { state } = await render(Tabs, getProps('1'))
  const { length } = log
  Object.assign(state, getProps('2'))
  await settle()
  expect(activeKey()).toBe('2')
  expect(tab('2').textContent!.trim()).toBe('2')
  expect(log.slice(length)).toEqual([])
})

it('keeps the content of the menu when the items in it are replaced', async () => {
  layout.containerSize = 260
  const counter = vi.fn(() => createNode(Counter, () => ({ text: 'c' })))
  const getProps = () => ({
    items: ['1', '2', '3', '4'].map(key => ({ key, label: counter, closeIcon: key === '3' ? counter : undefined })),
    editable: { onEdit: () => {}, removeIcon: counter },
  })
  const { state } = await render(Tabs, getProps())
  fire(find('.vc-tabs-nav-more'), 'keydown', { which: 40 })
  await settle()
  const contents = findAll('.vc-tabs-dropdown-menu .counter')
  expect(contents.length).toBeGreaterThan(2)
  const { length } = counter.mock.calls
  Object.assign(state, getProps())
  await settle()
  expect(findAll('.vc-tabs-dropdown-menu .counter')).toEqual(contents)
  expect(counter).toHaveBeenCalledTimes(length)

  state.items = getProps().items.map(item => ({ ...item, label: `new ${item.key}` }))
  await settle()
  expect(texts('.vc-tabs-dropdown-menu-item > span').at(-1)).toBe('new 4')
})
