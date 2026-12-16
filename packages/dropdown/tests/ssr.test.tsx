// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Dropdown from '../src'

describe('dropdown ssr', () => {
  it('renders when open without touching window', async () => {
    expect(typeof window).toBe('undefined')

    const html = await renderToString(createSSRApp(() => (
      <Dropdown open autoFocus overlay={<div>overlay</div>}>
        <button>trigger</button>
      </Dropdown>
    )))

    expect(html).toContain('trigger')
    expect(html).toContain('vc-dropdown-open')
  })
})
