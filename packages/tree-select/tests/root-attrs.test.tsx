import { afterEach, describe, expect, it } from 'vitest'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import TreeSelect from '../src'
import { createTreeData, flush, isVapor, mountSelect, prefix, query } from './util'

const root = () => query(`.${prefix}`)

describe('treeSelect root', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('takes attributes after mount, and gives them up again', async () => {
    const wrapper = await mountSelect()
    await wrapper.setProps({ 'data-a': '1' })
    expect(root().dataset.a).toBe('1')
    await wrapper.setProps({ class: 'mine', className: 'own', style: { width: '100px' }, title: 'hint' })
    expect(root().className).toContain('mine')
    expect(root().className).toContain('own')
    expect(root().style.width).toBe('100px')
    expect(root().title).toBe('hint')
    await wrapper.setProps({ 'data-a': undefined, 'class': undefined, 'className': undefined, 'style': undefined, 'title': undefined })
    expect(root().dataset.a).toBe(undefined)
    expect(root().className).not.toMatch(/mine|own/)
    expect(root().style.width).toBe('')
    wrapper.unmount()
  })

  it('switches between single, multiple and checkable', async () => {
    const wrapper = await mountSelect({ value: 'a' })
    expect(root().className).toContain(`${prefix}-single`)
    await wrapper.setProps({ multiple: true, value: ['a'] })
    expect(root().className).toContain(`${prefix}-multiple`)
    await wrapper.setProps({ multiple: false, treeCheckable: true })
    expect(root().className).toContain(`${prefix}-multiple`)
    await wrapper.setProps({ treeCheckable: undefined, value: 'b', disabled: true })
    expect(root().className).toContain(`${prefix}-single`)
    expect(root().className).toContain(`${prefix}-disabled`)
    wrapper.unmount()
  })

  // The output for Vapor has templates of the DOM, a server needs the one of the Virtual DOM
  it.skipIf(isVapor)('hydrates what a server has rendered', async () => {
    const create = () => createSSRApp({
      render: () => h(TreeSelect as any, { treeData: createTreeData(), treeCheckable: true, value: ['a2'], allowClear: true }),
    })
    const host = document.body.appendChild(document.createElement('div'))
    host.innerHTML = await renderToString(create())
    expect(host.textContent).toContain('A2')
    const element = root()
    const errors: any[] = []
    const app = create()
    app.config.warnHandler = message => errors.push(message)
    app.mount(host)
    await nextTick()
    await flush()
    expect(errors).toEqual([])
    expect(root()).toBe(element)
    app.unmount()
  })
})
