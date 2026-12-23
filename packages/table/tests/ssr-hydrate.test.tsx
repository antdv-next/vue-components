// @vitest-environment jsdom

import { afterEach, describe, expect, it } from 'vitest'
import { createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Table from '../src'

const Title = (props: { text: string }) => h('b', props.text)
Title.props = ['text']

// Not for Vapor, which has no vnodes to adopt a DOM node. In a hydrated app a component vnode that is rendered twice adopts its first DOM node
describe.skipIf(!!(Table as any).__vapor)('table mounted after hydration', () => {
  let cleanup: () => void

  afterEach(() => {
    cleanup()
  })

  it.each([
    ['y', { y: 100 }],
    ['x and y', { x: 500, y: 100 }],
  ])('renders the columns and titles of every part with scroll %s', async (_, scroll) => {
    const visible = ref(false)
    const columns = ['a', 'b'].map(key => ({ key, dataIndex: key, width: 100, title: <Title text={key} /> }))
    const render = () => h('div', visible.value
      ? [<Table columns={columns} data={[{ key: 1, a: 'A', b: 'B' }]} scroll={scroll} />]
      : [])

    const container = document.createElement('div')
    document.body.appendChild(container)
    container.innerHTML = await renderToString(createSSRApp(render))
    const app = createSSRApp(render)
    app.mount(container)
    cleanup = () => {
      app.unmount()
      container.remove()
    }

    visible.value = true
    await nextTick()
    await nextTick()

    const header = container.querySelector('.vc-table-header')!
    const body = container.querySelector('.vc-table-body')!
    expect(header.querySelectorAll('col')).toHaveLength(2)
    expect(body.querySelectorAll('col')).toHaveLength(2)
    expect(Array.from(header.querySelectorAll('th'), node => node.textContent)).toEqual(['a', 'b'])
    expect(Array.from(body.querySelectorAll('.vc-table-measure-row b'), node => node.textContent)).toEqual(['a', 'b'])
  })
})
