// @vitest-environment node
import { expect, it } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Tooltip from '../src'

// The Vapor output has DOM templates and cannot be rendered on a server
it.skipIf((Tooltip as any).__vapor)('renders the child on a server', async () => {
  expect(typeof window).toBe('undefined')
  const html = await renderToString(createSSRApp(() => (
    <Tooltip visible overlay="tip"><b aria-describedby="own">target</b></Tooltip>
  )))
  expect(html).toBe('<!--[--><b aria-describedby="own test-id">target</b><!----><!--]-->')
})
