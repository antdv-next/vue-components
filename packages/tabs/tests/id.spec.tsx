import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Tabs from '../src'

// The Vapor output holds DOM templates, a server has to render the Virtual DOM one
const isVapor = !!(Tabs as any).__vapor

const items = [{ key: '1', label: 'One' }, { key: '2', label: 'Two' }]

describe('tabs generated id', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    document.body.innerHTML = ''
  })

  it('exists from the first render, so that the tabs do not render again for it', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    const ids: any[] = []
    const renderTabBar = (props: any, TabNavList: any) => {
      ids.push(props.id)
      return h(TabNavList, props)
    }
    const wrapper = mount(Tabs as any, { props: { items, renderTabBar } })
    await nextTick()
    expect(ids[0]).toMatch(/^vc-tabs-\d+$/)
    expect(new Set(ids).size).toBe(1)
    wrapper.unmount()
  })

  it('gives every instance its own id', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const ids = new Set<string>()
    const renderTabBar = (props: any) => {
      ids.add(props.id)
      return null
    }
    const wrapper = mount(() => [1, 2, 3].map(key => h(Tabs as any, { key, items, renderTabBar })))
    expect(ids.size).toBe(3)
    wrapper.unmount()
  })

  it.skipIf(isVapor)('is not used on a server that has a dom', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    const render = () => renderToString(createSSRApp({ render: () => h(Tabs as any, { items }) }))
    const html = await render()
    expect(html).not.toMatch(/vc-tabs-\d/)
    expect(await render()).toBe(html)
  })

  it.skipIf(isVapor)('is not used while hydrating', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    const ids: any[] = []
    const renderTabBar = (props: any) => {
      ids.push(props.id)
      return h('i', props.id ?? 'none')
    }
    const App = { render: () => h(Tabs as any, { items, renderTabBar }) }
    const windowSpy = vi.spyOn(globalThis, 'window', 'get').mockReturnValue(undefined as any)
    const html = await renderToString(createSSRApp(App))
    windowSpy.mockRestore()
    expect(html).toContain('<i>none</i>')

    ids.length = 0
    const host = document.createElement('div')
    host.innerHTML = html
    document.body.appendChild(host)
    const app = createSSRApp(App)
    app.mount(host)
    expect(ids[0]).toBeFalsy()
    await nextTick()
    expect(ids.at(-1)).toMatch(/^vc-tabs-\d+$/)
    app.unmount()
  })
})
