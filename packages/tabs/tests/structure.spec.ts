import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Tabs from '../src'
import { find, findAll, flush, getItems, mockLayout, mountTabs, resize, settle, tab, texts } from './utils'

let mounted: Awaited<ReturnType<typeof mountTabs>> | undefined

async function render(props: Record<string, any>) {
  return mounted = await mountTabs(props)
}

function attrs(el: Element) {
  return Object.fromEntries(Array.from(el.attributes, ({ name, value }) => [name, value.trim()]).filter(([, value]) => value !== ''))
}

beforeEach(() => {
  vi.useFakeTimers()
  mockLayout(1000)
})

afterEach(() => {
  mounted?.wrapper.unmount()
  mounted = undefined
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('structure', () => {
  it('has the parts of the tab list and the panels', async () => {
    await render({ items: getItems(2) })
    expect(find('.vc-tabs').className).toBe('vc-tabs vc-tabs-top')
    expect(Array.from(find('.vc-tabs').children, el => el.className)).toEqual(['vc-tabs-nav', 'vc-tabs-body-holder'])
    expect(attrs(find('.vc-tabs-nav'))).toEqual({ 'class': 'vc-tabs-nav', 'role': 'tablist', 'aria-orientation': 'horizontal' })
    expect(Array.from(find('.vc-tabs-nav').children, el => el.className)).toEqual([
      'vc-tabs-extra-content',
      'vc-tabs-nav-wrap',
      'vc-tabs-nav-operations vc-tabs-nav-operations-hidden',
      'vc-tabs-extra-content',
    ])
    expect(Array.from(find('.vc-tabs-nav-list').children, el => el.className.trim())).toEqual([
      'vc-tabs-tab vc-tabs-tab-active',
      'vc-tabs-tab',
      'vc-tabs-ink-bar vc-tabs-ink-bar-animated',
    ])
    expect(attrs(tab('1'))).toEqual({ 'role': 'tab', 'aria-selected': 'true', 'class': 'vc-tabs-tab-btn', 'tabindex': '0' })
    expect(attrs(tab('2'))).toEqual({ 'role': 'tab', 'aria-selected': 'false', 'class': 'vc-tabs-tab-btn', 'tabindex': '-1' })
    expect(attrs(find('[role="tabpanel"]'))).toEqual({
      'id': 'vc-tabs-test-panel-1',
      'role': 'tabpanel',
      'tabindex': '0',
      'aria-labelledby': 'vc-tabs-test-tab-1',
      'aria-hidden': 'false',
      'class': 'vc-tabs-content vc-tabs-content-active',
    })
    expect(find('.vc-tabs-body').className).toBe('vc-tabs-body vc-tabs-body-top')
  })

  it('follows position, direction, class names and styles', async () => {
    const { state } = await render({
      items: getItems(2, { className: 'mine', style: { color: 'red' } }),
      tabPosition: 'left',
      className: 'root',
      style: { height: '10px' },
      tabBarStyle: { width: '20px' },
      tabBarGutter: 8,
      classNames: { header: 'c-header', item: 'c-item', indicator: 'c-indicator', body: 'c-body', content: 'c-content', operations: 'c-operations' },
      styles: { header: { top: '1px' }, item: { top: '2px' }, indicator: { top: '3px' }, body: { top: '4px' }, content: { top: '5px' } },
    })
    expect(find('.vc-tabs').className).toBe('vc-tabs vc-tabs-left root')
    expect(find('.vc-tabs').style.height).toBe('10px')
    expect(find('.vc-tabs-nav').getAttribute('aria-orientation')).toBe('vertical')
    expect(find('.vc-tabs-nav').className).toBe('vc-tabs-nav c-header')
    expect(find('.vc-tabs-nav').style.cssText).toBe('top: 1px; width: 20px;')
    expect(findAll('.c-item').map(el => el.style.marginTop)).toEqual(['', '8px'])
    expect(findAll('.c-item').map(el => el.style.top)).toEqual(['2px', '2px'])
    expect(find('.vc-tabs-ink-bar').classList).toContain('c-indicator')
    expect(find('.vc-tabs-ink-bar').style.top).toBe('3px')
    expect(find('.vc-tabs-nav-operations').classList).toContain('c-operations')
    expect(find('.vc-tabs-body').classList).toContain('c-body')
    expect(find('.vc-tabs-body').style.top).toBe('4px')
    expect(find('.vc-tabs-content').className).toBe('vc-tabs-content vc-tabs-content-active c-content mine')
    expect(find('.vc-tabs-content').style.cssText).toBe('top: 5px; color: red;')

    Object.assign(state, { tabPosition: 'top', direction: 'rtl', className: undefined, classNames: undefined, styles: undefined, style: undefined })
    await settle()
    expect(find('.vc-tabs').className).toBe('vc-tabs vc-tabs-top vc-tabs-rtl')
    expect(find('.vc-tabs').style.height).toBe('')
    expect(find('[data-node-key="2"]').style.marginInlineStart).toBe('8px')
    expect(find('.vc-tabs-nav').style.cssText).toBe('width: 20px;')
    expect(find('.vc-tabs-content').style.cssText).toBe('color: red;')
  })

  it('passes attributes to its root and follows them', async () => {
    const { state } = await render({ 'items': getItems(1), 'class': 'attr', 'data-a': '1', 'title': 'a' })
    expect(find('.vc-tabs').className).toBe('vc-tabs vc-tabs-top attr')
    expect(find('.vc-tabs').dataset.a).toBe('1')
    state['data-a'] = '2'
    delete state.title
    state.id = 'own'
    await settle()
    expect(find('.vc-tabs').dataset.a).toBe('2')
    expect(find('.vc-tabs').hasAttribute('title')).toBe(false)
    expect(find('.vc-tabs').id).toBe('own')
  })

  it('shows an icon before the label, and wraps text', async () => {
    const { state } = await render({ items: [
      { key: '1', label: 'plain' },
      { key: '2', label: 'text', icon: () => h('i', 'icon') },
      { key: '3', label: h('b', 'node'), icon: 'x' },
      { key: '4', label: 0 },
      { key: '5' },
    ] })
    const html = () => findAll('[role="tab"]').map(el => el.innerHTML.replace(/<!--.*?-->/g, ''))
    expect(html()).toEqual([
      '<span>plain</span>',
      '<span class="vc-tabs-tab-icon"><i>icon</i></span><span>text</span>',
      '<span class="vc-tabs-tab-icon">x</span><b>node</b>',
      '0',
      '',
    ])
    state.items = [{ key: '1', label: 'plain', icon: 'i' }, { key: '2', label: 'text 2' }, { key: '3', label: 'text' }]
    await settle()
    expect(html()).toEqual(['<span class="vc-tabs-tab-icon">i</span><span>plain</span>', '<span>text 2</span>', '<span>text</span>'])
  })

  it('ignores items without a key, and shows no tab without items', async () => {
    const { state } = await render({ items: [null, undefined, 'text', { label: 'no key' }, ...getItems(1)] })
    expect(texts('.vc-tabs-tab')).toEqual(['Tab 1'])
    state.items = undefined
    await settle()
    expect(texts('.vc-tabs-tab')).toEqual([])
    expect(findAll('[role="tabpanel"]')).toEqual([])
    state.items = getItems(2)
    await settle()
    expect(texts('.vc-tabs-tab')).toEqual(['Tab 1', 'Tab 2'])
  })
})

describe('tabBarExtraContent', () => {
  const extras = () => findAll('.vc-tabs-nav > .vc-tabs-extra-content').map(el => [el.previousElementSibling ? 'right' : 'left', el.innerHTML.replace(/<!--.*?-->/g, '')])

  it('is on the right, or where a map says', async () => {
    const { state } = await render({ items: getItems(1), tabBarExtraContent: 'text' })
    expect(extras()).toEqual([['left', ''], ['right', 'text']])

    state.tabBarExtraContent = h('b', 'node')
    await settle()
    expect(extras()).toEqual([['left', ''], ['right', '<b>node</b>']])

    state.tabBarExtraContent = { left: h('i', 'L') }
    await settle()
    expect(extras()).toEqual([['left', '<i>L</i>'], ['right', '']])

    state.tabBarExtraContent = { left: 'L', right: h('i', 'R') }
    await settle()
    expect(extras()).toEqual([['left', 'L'], ['right', '<i>R</i>']])

    state.tabBarExtraContent = { right: 'only' }
    await settle()
    expect(extras()).toEqual([['left', ''], ['right', 'only']])
  })

  it('has empty elements for a falsy value', async () => {
    const { state } = await render({ items: getItems(1), tabBarExtraContent: null })
    expect(extras()).toEqual([['left', ''], ['right', '']])
    for (const value of ['', false, 0]) {
      state.tabBarExtraContent = value
      await settle()
      expect(extras()).toEqual([['left', ''], ['right', '']])
    }
  })
})

describe('indicator', () => {
  const ink = () => {
    const { left, right, top, width, height, transform } = find('.vc-tabs-ink-bar').style
    return Object.fromEntries(Object.entries({ left, right, top, width, height, transform }).filter(([, value]) => value))
  }

  it('follows the active tab, `size` and `align`', async () => {
    const { state } = await render({ items: getItems(3), activeKey: '2' })
    expect(ink()).toEqual({ left: '150px', width: '100px', transform: 'translateX(-50%)' })

    state.activeKey = '3'
    await settle()
    expect(ink()).toEqual({ left: '250px', width: '100px', transform: 'translateX(-50%)' })

    state.indicator = { size: 20, align: 'start' }
    await settle()
    expect(ink()).toEqual({ left: '200px', width: '20px' })

    state.indicator = { size: (origin: number) => origin - 30, align: 'end' }
    await settle()
    expect(ink()).toEqual({ left: '300px', width: '70px', transform: 'translateX(-100%)' })

    state.indicator = undefined
    state.direction = 'rtl'
    await settle()
    expect(ink()).toMatchObject({ width: '100px', transform: 'translateX(50%)' })
  })

  it('runs along the side of vertical tabs', async () => {
    const { state } = await render({ items: getItems(3), activeKey: '2', tabPosition: 'left' })
    expect(ink()).toEqual({ top: '150px', height: '100px', transform: 'translateY(-50%)' })
    state.tabPosition = 'top'
    await resize()
    expect(ink()).toEqual({ left: '150px', width: '100px', transform: 'translateX(-50%)' })
  })

  it('has an animated class unless `animated` turns it off', async () => {
    const { state } = await render({ items: getItems(1) })
    const animated = () => find('.vc-tabs-ink-bar').classList.contains('vc-tabs-ink-bar-animated')
    expect(animated()).toBe(true)
    for (const [value, expected] of [[false, false], [true, true], [{ inkBar: false }, false], [{ tabPane: true }, true]]) {
      state.animated = value
      await settle()
      expect(animated()).toBe(expected)
    }
  })
})

it('uses a mobile layout without a "more" button', async () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148')
  await render({ items: getItems(3) })
  expect(find('.vc-tabs').classList).toContain('vc-tabs-mobile')
  expect(find('.vc-tabs-nav-operations')).toBeTruthy()
  expect(find('.vc-tabs-nav-more')).toBeNull()
})

it('declares the same props as ever', async () => {
  const props = Object.keys((Tabs as any).props)
  expect(props.sort()).toEqual([
    'activeKey',
    'animated',
    'className',
    'classNames',
    'defaultActiveKey',
    'destroyOnHidden',
    'direction',
    'editable',
    'getPopupContainer',
    'id',
    'indicator',
    'items',
    'locale',
    'more',
    'onChange',
    'onTabClick',
    'onTabScroll',
    'popupClassName',
    'prefixCls',
    'renderTabBar',
    'scrollPosition',
    'style',
    'styles',
    'tabBarExtraContent',
    'tabBarGutter',
    'tabBarStyle',
    'tabPosition',
  ])
  const wrapper = mount(Tabs, { props: { items: getItems(1) } as any })
  await flush()
  expect(wrapper.find('.vc-tabs').exists()).toBe(true)
  wrapper.unmount()
})
