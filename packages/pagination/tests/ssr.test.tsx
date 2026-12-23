import type { PaginationProps } from '../src'
import { describe, expect, it, vi } from 'vitest'
import { createSSRApp, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Pagination from '../src'
import enUS from '../src/locale/en_US'

// The Vapor output holds DOM templates, a server has to render the Virtual DOM one
describe.skipIf((Pagination as any).__vapor)('pagination on the server', () => {
  const props: PaginationProps = {
    total: 80,
    locale: enUS,
    defaultCurrent: 2,
    showTotal: total => `${total} in all`,
    showQuickJumper: { goButton: true },
    prevIcon: 'back',
    sizeChangerRender: ({ size }) => <b>{size}</b>,
  }

  it('renders the same markup as ever', async () => {
    const html = await renderToString(createSSRApp(() => <Pagination {...props} class="x" data-a="1" />))
    // Text passed as a prop has comments around it
    expect(html.replace(/<!--.*?-->/g, '')).toMatchInlineSnapshot(`"<ul class="vc-pagination x" style="" data-a="1"><li class="vc-pagination-total-text">80 in all</li><li class="vc-pagination-prev" style="" tabindex="0" aria-label="Previous Page">back</li><li title="1" class="vc-pagination-item vc-pagination-item-1" style=""><a rel="nofollow" role="button" aria-label="Page 1" tabindex="0">1</a></li><li title="2" class="vc-pagination-item vc-pagination-item-2 vc-pagination-item-active" style=""><a rel="nofollow" role="button" aria-label="Page 2" aria-current="page" tabindex="0">2</a></li><li title="3" class="vc-pagination-item vc-pagination-item-3" style=""><a rel="nofollow" role="button" aria-label="Page 3" tabindex="0">3</a></li><li title="4" class="vc-pagination-item vc-pagination-item-4" style=""><a rel="nofollow" role="button" aria-label="Page 4" tabindex="0">4</a></li><li title="5" class="vc-pagination-item vc-pagination-item-5 vc-pagination-item-before-jump-next" style=""><a rel="nofollow" role="button" aria-label="Page 5" tabindex="0">5</a></li><li class="vc-pagination-jump-next"><button type="button" tabindex="0" title="Next 5 Pages" class="vc-pagination-item-link" role="button" aria-label="Next 5 Pages"></button></li><li title="8" class="vc-pagination-item vc-pagination-item-8" style=""><a rel="nofollow" role="button" aria-label="Page 8" tabindex="0">8</a></li><li class="vc-pagination-next" style=""><button type="button" tabindex="0" title="Next Page" class="vc-pagination-item-link" role="button" aria-label="Next Page"></button></li><li class="vc-pagination-options"><b>10</b><div class="vc-pagination-options-quick-jumper">Go to<input type="text" value aria-label="Page">Page<button type="button" class="vc-pagination-options-quick-jumper-button">confirm</button></div></li></ul>"`)
  })

  it('hydrates', async () => {
    const onChange = vi.fn()
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const create = () => createSSRApp(() => <Pagination {...props} onChange={onChange} />)
    const host = document.body.appendChild(document.createElement('div'))
    host.innerHTML = await renderToString(create())
    const link = host.querySelector<HTMLElement>('.vc-pagination-item-3 a')!
    const app = create()
    app.mount(host)
    expect(host.querySelector('.vc-pagination-item-3 a')).toBe(link)
    await new Promise(resolve => setTimeout(resolve, 5))
    link.click()
    await nextTick()
    expect(onChange.mock.calls).toEqual([[3, 10]])
    expect(host.querySelector('.vc-pagination-item-active a')).toBe(link)
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
    app.unmount()
    host.remove()
    vi.restoreAllMocks()
  })
})
