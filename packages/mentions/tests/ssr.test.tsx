import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Mentions, { Option } from '../src'
import { getTexts, settle, type } from './utils'

const cases: [string, Record<string, any>][] = [
  ['plain', {}],
  ['with a suffix', { suffix: 'S', allowClear: true }],
]

// The Vapor output holds DOM templates, a server has to render the Virtual DOM one
describe.skipIf((Mentions as any).__vapor)('mentions ssr', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each(cases)('renders the value and hydrates without a mismatch (%s)', async (_, props) => {
    const render = () => h(Mentions, { ...props, class: 'c', defaultValue: 'hello' }, () => [h(Option, { value: 'a' }, () => 'A')])
    const container = document.body.appendChild(document.createElement('div'))
    container.innerHTML = await renderToString(createSSRApp(render))
    expect(container.innerHTML).toMatch(/<textarea[^>]*>hello<\/textarea>/)
    const field = container.querySelector('textarea')!

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const app = createSSRApp(render)
    app.mount(container)
    expect([...warn.mock.calls, ...error.mock.calls].flat().join('\n')).toBe('')
    expect(container.querySelector('textarea')).toBe(field)
    await settle(2)
    await type('@')
    expect(getTexts()).toEqual(['A'])
    warn.mockRestore()
    error.mockRestore()
    app.unmount()
  })
})
