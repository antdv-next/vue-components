import { describe, expect, it, vi } from 'vitest'
import { createSSRApp, nextTick, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Listy from '../src'
import { createItems } from './utils'

// The Vapor output holds DOM templates, a server has to render the Virtual DOM one
describe.skipIf((Listy as any).__vapor)('listy on the server', () => {
  const props = {
    items: createItems(3, 2),
    rowKey: 'id',
    height: 100,
    itemHeight: 20,
    sticky: true,
    group: { key: (item: any) => item.group, title: (key: any) => key },
    itemRender: (item: any) => <span>{item.id}</span>,
  }

  it('renders the same markup as ever', async () => {
    const render = async (virtual: boolean) => {
      const html = await renderToString(createSSRApp(() => <Listy {...props} virtual={virtual} class="x" data-a="1" />))
      // Text passed as a prop has comments around it
      return html.replace(/<!--.*?-->/g, '')
    }
    expect(await render(true)).toMatchInlineSnapshot(`"<div data-a="1" style="position:relative;" class="vc-listy x"><div class="vc-listy-holder" style="max-height:100px;overflow-y:auto;overflow-anchor:none;"><div style=""><div style="display:flex;flex-direction:column;" class="vc-listy-holder-inner"><div class="vc-listy-group-header" style="">G0</div><div class="vc-listy-item" style=""><span>0</span></div><div class="vc-listy-item" style=""><span>1</span></div><div class="vc-listy-group-header" style="">G1</div><div class="vc-listy-item" style=""><span>2</span></div></div></div></div></div>"`)
    expect(await render(false)).toMatchInlineSnapshot(`"<div data-a="1" class="vc-listy x" style="max-height:100px;overflow-y:auto;overflow-anchor:none;"><div class="vc-listy-group-section" data-key="group:G0"><div class="vc-listy-group-header vc-listy-group-header-sticky" style="">G0</div><div class="vc-listy-item" style="" data-key="item:0"><span>0</span></div><div class="vc-listy-item" style="" data-key="item:1"><span>1</span></div></div><div class="vc-listy-group-section" data-key="group:G1"><div class="vc-listy-group-header vc-listy-group-header-sticky" style="">G1</div><div class="vc-listy-item" style="" data-key="item:2"><span>2</span></div></div></div>"`)
  })

  it.each([true, false])('hydrates (virtual: %s)', async (virtual) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const items = shallowRef(props.items)
    const create = () => createSSRApp(() => <Listy {...props} items={items.value} virtual={virtual} />)
    const host = document.body.appendChild(document.createElement('div'))
    host.innerHTML = await renderToString(create())
    const item = host.querySelector('.vc-listy-item')!
    const app = create()
    app.mount(host)
    items.value = [{ ...items.value[0], id: 0 }]
    await nextTick()
    await nextTick()
    expect(host.querySelectorAll('.vc-listy-item')).toHaveLength(1)
    expect(host.querySelector('.vc-listy-item')).toBe(item)
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
    app.unmount()
    host.remove()
    vi.restoreAllMocks()
  })
})
