import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import TextArea from '../src'

const cases = [
  ['plain', {}],
  ['showCount and allowClear', { showCount: true, allowClear: true }],
  ['autoSize', { autoSize: true }],
] as const

// The Vapor output holds DOM templates, a server has to render the Virtual DOM one.
// The last test mounts a Virtual DOM app without interop, `tests/vapor` does the same for Vapor.
describe.skipIf((TextArea as any).__vapor)('textarea ssr', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each(cases)('does not render defaultValue as an attribute (%s)', async (_, props) => {
    const html = await renderToString(createSSRApp(() => h(TextArea, { ...props, defaultValue: 'hello' })))

    expect(html).not.toMatch(/defaultvalue/i)
    expect(html).toMatch(/<textarea[^>]*>hello<\/textarea>/)
  })

  it('hydrates the default value without mismatch', async () => {
    const render = () => h(TextArea, { defaultValue: 'hello' })
    const container = document.createElement('div')
    container.innerHTML = await renderToString(createSSRApp(render))
    document.body.appendChild(container)

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    createSSRApp(render).mount(container)

    const textarea = container.querySelector('textarea')!
    expect(textarea.value).toBe('hello')
    expect(textarea.defaultValue).toBe('hello')
    expect(textarea.hasAttribute('defaultvalue')).toBe(false)
    expect([...warn.mock.calls, ...error.mock.calls].flat().join('\n')).not.toMatch(/mismatch/i)
    warn.mockRestore()
    error.mockRestore()
  })

  it('keeps what was typed before it is hydrated', async () => {
    const render = () => h(TextArea, { defaultValue: 'hello' })
    const container = document.body.appendChild(document.createElement('div'))
    container.innerHTML = await renderToString(createSSRApp(render))
    const textarea = container.querySelector('textarea')!
    textarea.value = 'typed'
    // It is told as a mismatch, but only during development
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    createSSRApp(render).mount(container)
    expect(textarea.value).toBe('typed')
    warn.mockRestore()
    error.mockRestore()
  })

  it('keeps the default value for form reset when rendered on the client', async () => {
    const form = document.createElement('form')
    document.body.appendChild(form)
    createApp(() => h(TextArea, { defaultValue: 'hello' })).mount(form)

    const textarea = form.querySelector('textarea')!
    expect(textarea.hasAttribute('defaultvalue')).toBe(false)
    textarea.value = 'changed'
    form.reset()
    expect(textarea.value).toBe('hello')
  })
})
