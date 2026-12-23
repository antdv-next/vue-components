import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import TreeSelect, { SHOW_PARENT } from '../src'

const treeData = [
  { value: 'a', title: 'A', alias: 'Alias A' },
  { value: 'b', title: 'B', alias: 'Alias B' },
]

function mountSelect(props: Record<string, any>) {
  const wrapper = mount(TreeSelect as any, { props: { treeData, multiple: true, ...props } })
  const labels = () => wrapper.findAll('.vc-tree-select-selection-item-content').map(tag => tag.text())
  return { wrapper, labels }
}

describe('treeSelect label of removed nodes', () => {
  it('keeps the last label', async () => {
    const { wrapper, labels } = mountSelect({ value: ['a', 'b'] })
    expect(labels()).toEqual(['A', 'B'])

    await wrapper.setProps({ treeData: [{ value: 'a', title: 'New A' }, treeData[1]] })
    expect(labels()).toEqual(['New A', 'B'])
    await wrapper.setProps({ treeData: [treeData[1]] })
    expect(labels().sort()).toEqual(['B', 'New A'])
    await wrapper.setProps({ treeData: [] })
    expect(labels().sort()).toEqual(['B', 'New A'])

    // The tree has the node again
    await wrapper.setProps({ treeData: [{ value: 'a', title: 'Next A' }, { value: 'b' }] })
    expect(labels()).toEqual(['Next A', 'b'])
    wrapper.unmount()
  })

  it('keeps it in single mode, and after the value changed', async () => {
    const wrapper = mount(TreeSelect as any, { props: { treeData, value: 'a' } })
    const text = () => wrapper.text()
    expect(text()).toBe('A')
    await wrapper.setProps({ treeData: [] })
    expect(text()).toBe('A')

    await wrapper.setProps({ value: 'b' })
    expect(text()).toBe('b')
    // No longer selected in between, so its label is not known anymore
    await wrapper.setProps({ value: 'a' })
    expect(text()).toBe('a')
    await wrapper.setProps({ treeData })
    expect(text()).toBe('A')
    wrapper.unmount()
  })

  it('shows the value of a node which was never there, or has no label', async () => {
    const { wrapper, labels } = mountSelect({ value: ['x', 'a'] })
    expect(labels()).toEqual(['x', 'A'])
    await wrapper.setProps({ treeData: [{ value: 'a' }] })
    expect(labels()).toEqual(['x', 'a'])
    await wrapper.setProps({ treeData: [] })
    expect(labels()).toEqual(['x', 'a'])
    await wrapper.setProps({ treeData: [{ value: 'x', title: 'X' }] })
    expect(labels().sort()).toEqual(['X', 'a'])
    wrapper.unmount()
  })

  it('prefers the label of the value with `labelInValue`', async () => {
    const { wrapper, labels } = mountSelect({ labelInValue: true, value: [{ value: 'a' }, { value: 'b', label: 'Mine' }] })
    expect(labels()).toEqual(['A', 'Mine'])
    await wrapper.setProps({ treeData: [] })
    expect(labels()).toEqual(['A', 'Mine'])
    await wrapper.setProps({ value: [{ value: 'a', label: 'Changed' }, { value: 'b', label: 'Changed too' }] })
    expect(labels()).toEqual(['Changed', 'Changed too'])
    wrapper.unmount()
  })

  it('works with `treeCheckStrictly`, `treeNodeLabelProp` and `treeTitleRender`', async () => {
    const strictly = mountSelect({ treeCheckable: true, treeCheckStrictly: true, value: [{ value: 'a' }] })
    await strictly.wrapper.setProps({ treeData: [] })
    expect(strictly.labels()).toEqual(['A'])
    await strictly.wrapper.setProps({ value: [{ value: 'a', label: 'Changed' }] })
    expect(strictly.labels()).toEqual(['Changed'])
    strictly.wrapper.unmount()

    const alias = mountSelect({ treeNodeLabelProp: 'alias', value: ['a'] })
    expect(alias.labels()).toEqual(['Alias A'])
    await alias.wrapper.setProps({ treeData: [] })
    expect(alias.labels()).toEqual(['Alias A'])
    alias.wrapper.unmount()

    const render = mountSelect({ treeTitleRender: (node: any) => node.title && h('b', node.title), value: ['a'] })
    await render.wrapper.setProps({ treeData: [] })
    await render.wrapper.setProps({ treeData: [treeData[1]] })
    expect(render.labels()).toEqual(['A'])
    expect(render.wrapper.findAll('b')).toHaveLength(1)
    render.wrapper.unmount()
  })

  it('keeps the label of a checked parent', async () => {
    const { wrapper, labels } = mountSelect({
      treeCheckable: true,
      showCheckedStrategy: SHOW_PARENT,
      treeData: [{ value: 'p', title: 'Parent', children: treeData }],
      value: ['p'],
    })
    expect(labels()).toEqual(['Parent'])
    await wrapper.setProps({ treeData: [] })
    expect(labels()).toEqual(['Parent'])
    wrapper.unmount()
  })
})
