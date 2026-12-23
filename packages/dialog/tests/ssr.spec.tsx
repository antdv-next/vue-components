import { describe, expect, it, vi } from 'vitest'
import { createSSRApp, nextTick, shallowReactive } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Dialog from '../src'

// The Vapor output holds DOM templates, a server has to render the Virtual DOM one
describe.skipIf((Dialog as any).__vapor)('dialog on the server', () => {
  it('renders the same markup as ever, which can be hydrated', async () => {
    const state = shallowReactive<Record<string, any>>({
      visible: true,
      getContainer: false,
      title: 'Title',
      footer: <b>Footer</b>,
      closeIcon: 'x',
      width: 100,
      animation: 'zoom',
      modalRender: (node: any) => <section>{node}</section>,
    })
    const createApp = () => createSSRApp(() => <Dialog {...state}><p>content</p></Dialog>)
    const container = document.body.appendChild(document.createElement('div'))
    container.innerHTML = await renderToString(createApp())
    expect(container.innerHTML.replace(/<!--.*?-->/g, '')).toMatchInlineSnapshot(`"<div class="vc-dialog-root" style=""><div style="" class="vc-dialog-mask"></div><div class="vc-dialog-wrap" style=""><div role="dialog" aria-labelledby="v-1" aria-modal="true" style="width:100px;" class="vc-dialog" tabindex="-1"><section><div class="vc-dialog-container" style=""><button type="button" aria-label="Close" class="vc-dialog-close" style="">x</button><div class="vc-dialog-header" style=""><div class="vc-dialog-title" id="v-1" role="heading" aria-level="2" style="">Title</div></div><div class="vc-dialog-body" style=""><p>content</p></div><div class="vc-dialog-footer" style=""><b>Footer</b></div></div></section></div></div></div>"`)

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const body = container.querySelector('p')!
    const app = createApp()
    app.mount(container)
    await nextTick()
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    expect(container.querySelector('p')).toBe(body)
    state.title = 'Other'
    await nextTick()
    expect(container.querySelector('.vc-dialog-title')!.textContent).toBe('Other')
    expect(container.querySelector('p')).toBe(body)
    app.unmount()
    container.remove()
    vi.restoreAllMocks()
  })
})
