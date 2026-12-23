import { describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick, shallowReactive } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Drawer from '../src'

// The Vapor output holds DOM templates, a server has to render the Virtual DOM one
describe.skipIf((Drawer as any).__vapor)('drawer ssr', () => {
  it('should render when open without touching document', async () => {
    const html = await renderToString(createSSRApp(() =>
      h(Drawer, {
        open: true,
        getContainer: false,
        placement: 'right',
        width: 320,
      }),
    ))

    expect(html).toContain('vc-drawer')
  })

  it('renders the same markup as ever, which can be hydrated', async () => {
    const state = shallowReactive<Record<string, any>>({
      'open': true,
      'getContainer': false,
      'placement': 'left',
      'class': 'own',
      'resizable': true,
      'data-a': '1',
      'aria-label': 'label',
      'motion': { name: 'move' },
    })
    const createApp = () => createSSRApp(() => <Drawer {...state}><p>content</p></Drawer>)
    const container = document.body.appendChild(document.createElement('div'))
    container.innerHTML = await renderToString(createApp())
    expect(container.innerHTML.replace(/<!--.*?-->/g, '')).toMatchInlineSnapshot(`"<div class="vc-drawer vc-drawer-left vc-drawer-open vc-drawer-inline" style="" tabindex="-1"><div class="vc-drawer-mask" style=""></div><div class="vc-drawer-content-wrapper" style="width:378px;" data-a="1"><div class="vc-drawer-resizable-dragger vc-drawer-resizable-dragger-left vc-drawer-resizable-dragger-horizontal" style=""></div><div class="vc-drawer-section own" style="" role="dialog" aria-label="label" aria-modal="true"><p>content</p></div></div></div>"`)

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const section = container.querySelector('.vc-drawer-section')!
    const app = createApp()
    app.mount(container)
    await nextTick()
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    expect(container.querySelector('.vc-drawer-section')).toBe(section)
    state.placement = 'top'
    await nextTick()
    expect(container.querySelector('.vc-drawer-top .vc-drawer-section')).toBe(section)
    app.unmount()
    container.remove()
    vi.restoreAllMocks()
  })
})
