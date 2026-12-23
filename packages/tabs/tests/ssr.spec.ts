import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Tabs from '../src'
import { flush } from './utils'

// The Vapor output holds DOM templates, a server has to render the Virtual DOM one
const isVapor = !!(Tabs as any).__vapor

const items = [
  { key: '1', label: h('b', 'one'), icon: 'i', children: 'one' },
  { key: '2', label: 'two', children: () => h('p', 'two'), forceRender: true },
  { key: '3', label: 'three', disabled: true },
]

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe.skipIf(isVapor)('server rendering', () => {
  it.each<[string, Record<string, any>]>([
    ['by default', {}],
    ['with extra content and buttons', { editable: { onEdit: () => {} }, tabBarExtraContent: { left: h('i', 'L') }, tabPosition: 'left', direction: 'rtl' }],
    ['with `renderTabBar`', { renderTabBar: (props: any, TabNavList: any) => h('div', [h(TabNavList, props, { default: (node: any) => h('span', [node]) })]) }],
    ['with animated panels', { activeKey: '2', animated: { tabPane: true, tabPaneMotion: { name: 'fade' } } }],
  ])('is hydrated without a mismatch %s', async (_name, props) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const render = () => h(Tabs, { items, ...props } as any)
    const host = document.body.appendChild(document.createElement('div'))
    host.innerHTML = await renderToString(createSSRApp(render))
    const tabs = Array.from(host.querySelectorAll('[role="tab"], [role="tabpanel"]'))
    expect(tabs).toHaveLength('animated' in props ? 4 : 5)

    const app = createSSRApp(render)
    app.mount(host)
    await flush()
    expect(Array.from(host.querySelectorAll('[role="tab"], [role="tabpanel"]'))).toEqual(tabs)
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    app.unmount()
  })
})
