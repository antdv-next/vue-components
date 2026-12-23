import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, onUpdated, reactive, ref, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Collapse, { Panel } from '../src'

const isVapor = !!(Collapse as any).__vapor

const onContentUpdated = vi.fn()

const Card = defineComponent((_, { slots }) => {
  onUpdated(onContentUpdated)
  return () => <section>{slots.default?.()}</section>
})

function toggle(wrapper: any, index: number) {
  return wrapper.findAll('.vc-collapse-header')[index].trigger('click')
}

describe('collapse content updates', () => {
  it('only updates the content of the panel that is opened', async () => {
    onContentUpdated.mockClear()
    const items = Array.from({ length: 10 }, (_, i) => ({
      key: i,
      label: i,
      children: i % 2 ? h(Card, null, { default: () => i }) : [h(Card, null, { default: () => i })] as any,
    }))
    const wrapper = mount(Collapse, { props: { items, defaultActiveKey: items.map(item => item.key) } })

    await toggle(wrapper, 0)
    expect(wrapper.findAll('.vc-collapse-item-active')).toHaveLength(9)
    expect(onContentUpdated).not.toHaveBeenCalled()
    await toggle(wrapper, 0)
    expect(wrapper.findAll('section')).toHaveLength(10)
    // Content follows what it reads in Vapor, so there is nothing to update
    expect(onContentUpdated).toHaveBeenCalledTimes(isVapor ? 0 : 1)
  })

  // Vapor only follows what is reactive
  it.skipIf(isVapor)('shows what has changed while the panel was closed', async () => {
    let text = 'a'
    const list = ['a']
    const items = [
      { key: 1, label: 1, children: h(Card, null, { default: () => text }) },
      { key: 2, label: 2, children: list as any },
    ]
    const wrapper = mount(Collapse, { props: { items, defaultActiveKey: [1, 2] } })
    await toggle(wrapper, 0)
    await toggle(wrapper, 1)

    text = 'b'
    list.push('b')
    await toggle(wrapper, 0)
    await toggle(wrapper, 1)
    expect(wrapper.findAll('.vc-collapse-body').map(body => body.text())).toEqual(['b', 'ab'])
  })

  // Vapor only follows what is reactive
  it.skipIf(isVapor)('updates content that reads outer state when the parent renders', async () => {
    let text = 'a'
    const tick = ref(0)
    const list = ['a']
    const items = [
      { key: 1, label: 1, children: h(Card, null, { default: () => text }) },
      { key: 2, label: 2, children: list as any },
    ]
    const wrapper = mount(() => (
      <Collapse items={items} defaultActiveKey={[1, 2]} data-tick={tick.value} />
    ))
    const texts = () => wrapper.findAll('.vc-collapse-body').map(body => body.text())
    await toggle(wrapper, 0)
    await toggle(wrapper, 0)

    text = 'b'
    list.push('b')
    tick.value += 1
    await nextTick()
    expect(texts()).toEqual(['b', 'ab'])
  })

  it('updates items that change in place', async () => {
    const items = reactive([
      { key: 1, label: 1, children: ['a'] as any },
      { key: 2, label: 2, children: 'a' },
    ])
    const wrapper = mount(Collapse, { props: { items, defaultActiveKey: [1, 2] } })
    const texts = () => wrapper.findAll('.vc-collapse-body').map(body => body.text())

    items[0].children.push('b')
    items[1].children = 'c'
    await nextTick()
    expect(texts()).toEqual(['ab', 'c'])
  })

  // Vapor only follows what is reactive
  it.skipIf(isVapor)('updates content that reads outer state when an item is changed in place', async () => {
    let text = 'a'
    const items = reactive([
      { key: 1, label: 1, children: h(Card, null, { default: () => text }), styles: { header: { color: 'red' } } },
      { key: 2, label: 2, children: 'c' },
    ])
    const wrapper = mount(Collapse, {
      props: {
        items,
        defaultActiveKey: [1],
        // Together with the panel that is opened
        onChange: () => {
          text = 'd'
          items[1].label = 3
        },
      },
    })
    const content = () => wrapper.find('section').text()

    text = 'b'
    items[1].label = 2.5
    await nextTick()
    expect(content()).toBe('b')

    text = 'c'
    items[0].styles!.header.color = 'blue'
    await nextTick()
    expect(content()).toBe('c')

    await toggle(wrapper, 1)
    expect(content()).toBe('d')
  })

  // Vapor only follows what is reactive
  it.skipIf(isVapor)('updates content that reads outer state when the expand icon changes', async () => {
    let text = 'a'
    const icon = ref('x')
    const items = [{ key: 1, label: 1, children: h(Card, null, { default: () => text }) }]
    const wrapper = mount(Collapse, {
      props: { items, defaultActiveKey: [1], expandIcon: () => <i>{icon.value}</i> },
    })

    text = 'b'
    icon.value = 'y'
    await nextTick()
    expect(wrapper.find('section').text()).toBe('b')
  })

  it('remounts the same content with destroyOnHidden', async () => {
    const text = ref('a')
    const items = [1, 2].map(key => ({
      key,
      label: key,
      children: h('p', [h(Card, null, { default: () => `${text.value}${key}` })]),
    }))
    const wrapper = mount(Collapse, {
      props: { items, defaultActiveKey: [1, 2], destroyOnHidden: true },
      global: { stubs: { transition: true } },
    })
    const texts = () => wrapper.findAll('.vc-collapse-body').map(body => body.text())

    for (const value of ['b', 'c']) {
      await toggle(wrapper, 0)
      // It leaves with a transition, which cannot be stubbed in Vapor
      await vi.waitFor(() => expect(texts()).toHaveLength(1))
      expect(texts()).toEqual([wrapper.findAll('section')[0].text()])
      text.value = value
      await toggle(wrapper, 0)
      expect(texts()).toEqual([`${value}1`, `${value}2`])
    }
  })

  it('updates a panel that is used on its own', async () => {
    // A plain list is enough in the Virtual DOM, and Vapor only follows what is reactive
    const list = isVapor ? reactive(['a']) : ['a']
    const tick = shallowRef(0)
    const wrapper = mount(() => (
      <Panel prefixCls="vc-collapse" isActive header={tick.value} children={list as any} />
    ))
    list.push('b')
    tick.value += 1
    await nextTick()
    expect(wrapper.find('.vc-collapse-body').text()).toBe('ab')
    expect(wrapper.html()).not.toContain('version')
  })

  // A server renders the Virtual DOM build
  it.skipIf(isVapor)('removes unexpected nodes from the content when it is hydrated', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
    let children = ['a', 'b']
    const App = () => (
      <Collapse defaultActiveKey={[1]} items={[{ key: 1, label: 1, children: children.map(i => <i>{i}</i>) as any }]} />
    )
    const container = document.createElement('div')
    container.innerHTML = await renderToString(createSSRApp(App))
    children = ['a']
    const app = createSSRApp(App)
    app.mount(container)
    expect(container.querySelector('.vc-collapse-body')!.textContent).toBe('a')
    app.unmount()
    vi.restoreAllMocks()
  })
})
