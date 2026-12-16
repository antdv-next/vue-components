import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createVNode, defineComponent, Fragment, h, isVNode, openBlock, createElementBlock as rawBlock } from 'vue'
import { cloneFreshVNode } from '../src/vnode'

const Child = defineComponent({ setup: () => () => h('b', 'child') })
const WithIcon = defineComponent({ props: ['icon', 'count'], setup: props => () => h('i', [props.icon]) })

describe('cloneFreshVNode', () => {
  it('clears the mount state of components and leaves the source alone', () => {
    const child = h(Child)
    const source = h('div', [child, h(Fragment, [h(Child)])])
    const wrapper = mount(() => source)
    const { el, component } = child
    expect(component).toBeTruthy()

    const cloned: any = cloneFreshVNode(source)
    for (const node of [cloned.children[0], cloned.children[1].children[0]]) {
      expect(node.type).toBe(Child)
      expect(node.el).toBeNull()
      expect(node.component).toBeNull()
    }
    expect(source.children).toContain(child)
    expect(child.el).toBe(el)
    expect(child.component).toBe(component)
    wrapper.unmount()
  })

  it('clones vnodes in the props of a component', () => {
    const icon = h(Child)
    const source = h(WithIcon, { icon, count: 1 })
    const wrapper = mount(() => source)
    expect(icon.component).toBeTruthy()

    const cloned: any = cloneFreshVNode(source)
    expect(cloned.props).toMatchObject({ count: 1 })
    expect(cloned.props.icon).not.toBe(icon)
    expect(cloned.props.icon.type).toBe(Child)
    expect(cloned.props.icon.el).toBeNull()
    expect(cloned.props.icon.component).toBeNull()
    expect(source.props!.icon).toBe(icon)
    wrapper.unmount()
  })

  it('drops the dynamic children of a compiled block', () => {
    const block: any = (openBlock(), rawBlock('div', null, [createVNode(Child)]))
    expect(block.dynamicChildren).toHaveLength(1)
    const cloned: any = cloneFreshVNode(block)
    expect(cloned.dynamicChildren).toBeNull()
    expect(cloned.children[0]).not.toBe(block.children[0])
    expect(block.dynamicChildren).toHaveLength(1)
  })

  it('applies extra props and a key', () => {
    const cloned: any = cloneFreshVNode(h('span', { class: 'a', title: 't' }), { class: 'b', key: 'k' })
    expect(cloned.key).toBe('k')
    expect(cloned.props).toMatchObject({ class: 'a b', title: 't' })
  })

  it('clones arrays item by item and returns other values as they are', () => {
    const node = h(Child)
    const fn = () => null
    const list = cloneFreshVNode([node, 'text', fn]) as any[]
    expect(isVNode(list[0])).toBe(true)
    expect(list[0]).not.toBe(node)
    expect(list.slice(1)).toEqual(['text', fn])
    for (const value of ['text', 0, null, undefined, fn]) {
      expect(cloneFreshVNode(value)).toBe(value)
    }
  })
})
