// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Overflow from '../src'

describe('Overflow SSR', () => {
  // The Vapor output holds DOM templates, a server has to render the Virtual DOM one
  it.skipIf((Overflow as any).__vapor)('merges item classes into a single class attribute', async () => {
    const PassThroughItem = defineComponent(
      (_props, { slots, attrs }) => () => (
        <Overflow.Item component="li" role="menuitem" {...attrs}>
          {slots.default?.()}
        </Overflow.Item>
      ),
      {
        inheritAttrs: false,
      },
    )

    const html = await renderToString(createSSRApp(() => (
      <Overflow
        component="ul"
        data={[{ key: 'Dashboard', label: '仪表盘' }]}
        itemKey="key"
        maxCount="responsive"
        ssr="full"
        renderRawItem={(item: { label: string }) => (
          <PassThroughItem
            className="ant-menu-item ant-menu-item-selected"
          >
            {item.label}
          </PassThroughItem>
        )}
      />
    )))

    const itemOpenTag = html.match(/<li[^>]*>/)?.[0] ?? ''

    expect(itemOpenTag.match(/\bclass="/g)).toHaveLength(1)
    expect(itemOpenTag).toContain('vc-overflow-item')
    expect(itemOpenTag).toContain('ant-menu-item')
    expect(itemOpenTag).toContain('ant-menu-item-selected')
  })

  it.skipIf((Overflow as any).__vapor)('renders everything with `full` and is hydrated', async () => {
    const App = () => (
      <Overflow
        class="mine"
        data={['A', 'B']}
        maxCount="responsive"
        ssr="full"
        prefix="P"
        renderItem={(item: string) => <b>{item}</b>}
        suffix={() => <i>S</i>}
      />
    )
    const html = await renderToString(createSSRApp(App))
    expect(html.replace(/<!--.*?-->/g, '')).toMatchInlineSnapshot(`"<div class="vc-overflow mine" style=""><div class="vc-overflow-item vc-overflow-item-prefix" style="opacity:1;order:-1;">P</div><div class="vc-overflow-item" style="opacity:1;order:0;"><b>A</b></div><div class="vc-overflow-item" style="opacity:1;order:1;"><b>B</b></div><div class="vc-overflow-item vc-overflow-item-rest" style="opacity:0;height:0;overflow-y:hidden;order:9007199254740991;pointer-events:none;position:absolute;" aria-hidden="true">+ 0 ...</div><div class="vc-overflow-item vc-overflow-item-suffix" style="opacity:1;order:9007199254740991;"><i>S</i></div></div>"`)

    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const host = document.createElement('div')
    host.innerHTML = html
    const item = host.querySelector('b')
    const app = createSSRApp(App)
    app.mount(host)
    expect(host.querySelector('b')).toBe(item)
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
    app.unmount()
    vi.restoreAllMocks()
  })
})
