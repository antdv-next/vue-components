import { _rs } from '@v-c/resize-observer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as vue from 'vue'
import { createApp, createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Menu, { isVapor } from './util'

describe('Menu SSR', () => {
  // The server renderer of Vue 3.5 cannot render Vapor components
  it.skipIf(isVapor)('keeps horizontal item classes when overflow is enabled', async () => {
    const html = await renderToString(createSSRApp(() => (
      <Menu
        prefixCls="ant-menu"
        mode="horizontal"
        selectedKeys={['Dashboard']}
        items={[
          { key: 'Dashboard', label: '仪表盘' },
          { key: 'Users', label: '用户' },
        ]}
      />
    )))

    const itemOpenTag = html.match(/<li[^>]*Dashboard[^>]*>|<li[^>]*>/)?.[0] ?? ''

    expect(itemOpenTag.match(/\bclass="/g)).toHaveLength(1)
    expect(itemOpenTag).toContain('ant-menu-overflow-item')
    expect(itemOpenTag).toContain('ant-menu-item')
    expect(itemOpenTag).toContain('ant-menu-item-selected')
  })

  // A shared component vnode must not adopt the DOM it got in another place
  describe.each([false, true])('component nodes, hydrated: %s', (hydrated) => {
    const test = it.skipIf(isVapor && hydrated)
    let cleanup: () => void

    async function mountMenu(render: () => any) {
      const container = document.createElement('div')
      document.body.appendChild(container)
      if (hydrated) {
        container.innerHTML = await renderToString(createSSRApp(render))
      }
      const app = hydrated ? createSSRApp(render) : createApp(render)
      if (isVapor)
        app.use((vue as any).vaporInteropPlugin)
      app.mount(container)
      cleanup = () => {
        app.unmount()
        container.remove()
      }
      await flush()
      return container
    }

    async function flush() {
      await nextTick()
      await new Promise(resolve => setTimeout(resolve, 20))
      await nextTick()
    }

    const Label = (props: { text: string }) => h('b', props.text)
    Label.props = ['text']

    const texts = (nodes: Iterable<Element>) => Array.from(nodes, node => node.textContent)

    afterEach(() => {
      cleanup()
      vi.restoreAllMocks()
    })

    test('shows the expand icon on every submenu', async () => {
      const container = await mountMenu(() => (
        <Menu
          mode="inline"
          defaultOpenKeys={['0']}
          expandIcon={<Label text="icon" />}
          items={[0, 1].map(i => ({
            key: `${i}`,
            label: <Label text={`sub${i}`} />,
            children: [{ key: `${i}-0`, label: 'x', children: [{ key: `${i}-0-0`, label: 'y' }] }],
          }))}
        />
      ))
      expect(texts(container.querySelectorAll('.vc-menu-submenu-title'))).toEqual(['sub0icon', 'xicon', 'sub1icon'])

      container.querySelectorAll<HTMLElement>('.vc-menu-submenu-title')[2]!.click()
      await flush()
      expect(texts(container.querySelectorAll('.vc-menu-submenu-title'))).toEqual(['sub0icon', 'xicon', 'sub1icon', 'xicon'])
    })

    test('shows the hidden items in the overflow popup', async () => {
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100)
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(40)

      const container = await mountMenu(() => (
        <Menu
          mode="horizontal"
          triggerSubMenuAction="click"
          items={[
            ...[0, 1, 2].map(i => ({ key: `${i}`, label: <Label text={`item${i}`} />, extra: <Label text="+" /> })),
            { key: 'sub', label: h('span', [h(Label, { text: 'sub' })]), children: [{ key: 'child', label: 'child' }] },
            { key: 'last', label: h('span', [h(Label, { text: 'last' })]) },
          ]}
        />
      ))
      const root = container.querySelector('.vc-menu-root')!
      const targets = [root, ...root.children]
      _rs?.(targets.map(target => ({ target }) as ResizeObserverEntry))
      await flush()

      document.querySelector<HTMLElement>('.vc-menu-overflow-item-rest .vc-menu-submenu-title')!.click()
      await flush()

      await vi.waitFor(() => {
        expect(texts(document.querySelectorAll('.vc-menu-submenu-popup .vc-menu-sub > li')))
          .toEqual(['item1+', 'item2+', 'sub', 'last'])
      })
      expect(texts(root.querySelectorAll(':scope > li:not(.vc-menu-overflow-item-rest)')))
        .toEqual(['item0+', 'item1+', 'item2+', 'sub', 'last'])
    })

    test('keeps the submenu in the popup and in the inline list apart', async () => {
      const collapsed = ref(true)
      const text = ref('one')
      const container = await mountMenu(() => (
        <Menu
          mode="inline"
          inlineCollapsed={collapsed.value}
          triggerSubMenuAction="click"
          items={[{ key: 'sub', label: 'sub', children: [1, 2].map(i => ({ key: `${i}`, label: <Label text={`${text.value}${i}`} /> })) }]}
        />
      ))
      const getPopup = () => texts(document.querySelectorAll('.vc-menu-submenu-popup .vc-menu-sub > li'))
      const getInline = () => texts(container.querySelectorAll('.vc-menu-sub.vc-menu-inline > li'))

      container.querySelector<HTMLElement>('.vc-menu-submenu-title')!.click()
      await vi.waitFor(() => expect(getPopup()).toEqual(['one1', 'one2']))

      collapsed.value = false
      await flush()
      if (!getInline().length) {
        container.querySelector<HTMLElement>('.vc-menu-submenu-title')!.click()
      }
      await vi.waitFor(() => expect(getInline()).toEqual(['one1', 'one2']))

      text.value = 'two'
      await flush()
      expect(getInline()).toEqual(['two1', 'two2'])

      // Back to the popup, which was kept in the meantime
      collapsed.value = true
      await flush()
      if (!document.querySelector('.vc-menu-submenu-open')) {
        container.querySelector<HTMLElement>('.vc-menu-submenu-title')!.click()
      }
      await vi.waitFor(() => expect(getPopup()).toEqual(['two1', 'two2']))
    })
  })
})
