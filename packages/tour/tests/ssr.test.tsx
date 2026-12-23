// @vitest-environment node
import { expect, it } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Tour from '../src'

// The Vapor output holds DOM templates, a server has to render the Virtual DOM one
it.skipIf((Tour as any).__vapor)('renders on a server without touching window', async () => {
  expect(typeof window).toBe('undefined')
  const html = await renderToString(createSSRApp(() => <div><Tour open steps={[{ title: 'one' }]} /></div>))
  expect(html.replace(/<!--.*?-->/g, '')).toBe('<div></div>')
})
