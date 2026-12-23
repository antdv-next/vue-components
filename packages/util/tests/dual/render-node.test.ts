import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createTextVNode, defineComponent, h, nextTick, shallowReactive, shallowRef } from 'vue'
import createNode from '../../src/createNode'
import Child from './Child.vue'
import DefaultNodeHost from './DefaultNodeHost.vue'
import FunctionRoots from './FunctionRoots.vue'
import GetterNodeHost from './GetterNodeHost.vue'
import Injecting from './Injecting.vue'
import NodeHost from './NodeHost.vue'

const text = (wrapper: any) => wrapper.element.textContent

describe('useRenderNode', () => {
  it('passes the arguments and follows them', async () => {
    const wrapper = mount(NodeHost, { props: { node: (a: string, b: number) => `${a}${b}`, args: ['x', 1] } })
    expect(text(wrapper)).toBe('x1')
    await wrapper.setProps({ args: ['y', 2] })
    expect(text(wrapper)).toBe('y2')
  })

  it.each([['zero', 0, '0'], ['false', false, ''], ['a list', ['a', null, 1], 'a1'], ['a nested list', ['a', ['b', [1]]], 'ab1']])('renders %s', (_, node, expected) => {
    expect(text(mount(NodeHost, { props: { node } }))).toBe(expected)
    expect(text(mount(NodeHost, { props: { node: () => node } }))).toBe(expected)
  })

  it('leaves the list it is given alone', async () => {
    const node = shallowReactive(['a', null, 1])
    expect(text(mount(NodeHost, { props: { node } }))).toBe('a1')
    await nextTick()
    expect([...node]).toEqual(['a', null, 1])
  })

  it('changes between text, components, lists and nothing', async () => {
    const component = () => createNode(Child, () => ({ label: 'c' }))
    const wrapper = mount(NodeHost, { props: { node: undefined as any } })
    const kinds: [any, string][] = [[component, 'c0'], [() => 'text', 'text'], ['plain', 'plain'], [() => ['l', 1], 'l1'], [() => createTextVNode('v'), 'v'], [null, '']]
    // Every kind after every other one
    for (const from of kinds) {
      for (const to of kinds) {
        for (const [node, expected] of [from, to, from]) {
          await wrapper.setProps({ node })
          expect(text(wrapper)).toBe(expected)
        }
      }
    }
  })

  it('provides to what a function creates in a computed, and reports what it exposes', async () => {
    const label = shallowRef('a')
    const node = shallowRef(() => createNode(Injecting, () => ({ label: label.value })))
    const roots = new Map<PropertyKey, any>()
    const onRoot = (root: any, key: PropertyKey, exposed?: any) => root ? roots.set(key, exposed) : roots.delete(key)
    const wrapper = mount(defineComponent(() => () => h(FunctionRoots, { node: node.value, onRoot })), {
      global: { provide: { theme: 'dark' } },
    })
    expect(text(wrapper)).toBe('a-dark')
    label.value = 'b'
    await nextTick()
    expect(text(wrapper)).toBe('b-dark')
    node.value = () => createNode(Injecting, () => ({ label: 'c' }))
    await nextTick()
    expect(text(wrapper)).toBe('c-dark')
    expect([...roots.values()].map(exposed => exposed?.hello)).toEqual(['injecting'])
    // Counted one by one
    node.value = () => [createNode(Injecting, () => ({ label: 'd' })), createNode(Injecting, () => ({ label: 'e' }))]
    await nextTick()
    expect(text(wrapper)).toBe('d-darke-dark')
    expect([...roots.values()].map(exposed => exposed?.hello)).toEqual(['injecting', 'injecting'])
    node.value = () => null
    await nextTick()
    expect(roots.size).toBe(0)
  })

  it('keeps the content of an inline function', async () => {
    const life: number[] = []
    const Content = defineComponent(() => () => h(Child, { label: 'c', onLife: (change: number) => life.push(change) }))
    const tick = shallowRef(0)
    const wrapper = mount(defineComponent(() => () => h(NodeHost, { 'data-tick': tick.value, 'node': () => h(Content) })))
    for (let i = 0; i < 3; i++) {
      tick.value++
      await nextTick()
    }
    expect(life).toEqual([1])
    wrapper.unmount()
    expect(life).toEqual([1, -1])
  })

  it('unmounts the components of a function that runs again', async () => {
    let alive = 0
    const onLife = (change: number) => alive += change
    const label = shallowRef('a')
    const node = () => {
      const current = label.value
      return createNode(Child, () => ({ onLife, label: current }))
    }
    const wrapper = mount(NodeHost, { props: { node, show: true } })
    expect(alive).toBe(1)
    for (const next of ['b', 'c', 'd']) {
      label.value = next
      await nextTick()
      expect(text(wrapper)).toBe(`${next}0`)
      expect(alive).toBe(1)
    }
    await wrapper.setProps({ node: () => 'plain' })
    expect(alive).toBe(0)
    await wrapper.setProps({ node })
    expect(alive).toBe(1)
    await wrapper.setProps({ show: false })
    expect(alive).toBe(0)
  })
})

describe('createNode', () => {
  it('does not keep unused nodes of earlier runs alive', async () => {
    const tick = shallowRef(0)
    const label = shallowRef('a')
    const getProps = vi.fn(() => ({ label: label.value }))
    const node = () => {
      createNode(Child, getProps)
      return `x${tick.value}`
    }
    mount(NodeHost, { props: { node } })
    const countCalls = async () => {
      getProps.mockClear()
      label.value += 'b'
      await nextTick()
      return getProps.mock.calls.length
    }
    const before = await countCalls()
    for (let i = 0; i < 3; i++) {
      tick.value++
      await nextTick()
    }
    expect(await countCalls()).toBe(before)
  })

  it.each([
    ['as is', (node: any) => node],
    ['in a list', (node: any) => ['[', node, ']']],
    ['next to vnodes', (node: any) => [h('b', '['), node, h('b', ']')]],
  ])('lets a render function return the default node %s', async (name, itemRender) => {
    const wrapper = mount(DefaultNodeHost, { props: { itemRender, label: 'a' } })
    const wrap = (value: string) => name === 'as is' ? value : `[${value}]`
    expect(text(wrapper)).toBe(wrap('a0'))
    wrapper.element.querySelector('em')!.click()
    await nextTick()
    // Following a prop keeps the state of the node
    await wrapper.setProps({ label: 'b' })
    expect(text(wrapper)).toBe(wrap('b1'))
  })

  it('keeps a node from a getter alive while the function runs again', async () => {
    const active = shallowRef(false)
    const life: number[] = []
    const itemRender = (_: number, info: any) => {
      const { originNode } = info
      return active.value ? [originNode, '*'] : originNode
    }
    const wrapper = mount(GetterNodeHost, { props: { itemRender, item: 0, label: 'a', onLife: (change: number) => life.push(change) } })
    active.value = true
    await nextTick()
    wrapper.element.querySelector('em')!.click()
    await nextTick()
    await wrapper.setProps({ label: 'b' })
    expect(text(wrapper)).toBe('b1*')
    expect(life.reduce((sum, change) => sum + change)).toBe(1)
    wrapper.unmount()
    expect(life.reduce((sum, change) => sum + change)).toBe(0)
  })

  it('creates no node from a getter that is not read', async () => {
    const onRead = vi.fn()
    const wrapper = mount(GetterNodeHost, { props: { itemRender: (item: number) => `x${item}`, item: 0, onRead } })
    await wrapper.setProps({ item: 1 })
    expect(text(wrapper)).toBe('x1')
    expect(onRead).not.toHaveBeenCalled()
  })

  it('leaves nothing behind if the node is not used', async () => {
    const onLife = vi.fn()
    const wrapper = mount(DefaultNodeHost, { props: { itemRender: () => 'x', label: 'a', onLife } })
    expect(text(wrapper)).toBe('x')
    wrapper.unmount()
    expect(onLife).not.toHaveBeenCalled()
  })
})
