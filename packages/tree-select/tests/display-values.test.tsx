import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import TreeSelect, { SHOW_CHILD, SHOW_PARENT } from '../src'

const treeData = [
  { title: 'A', value: 'a', children: [{ title: 'A1', value: 'a1' }, { title: 'A2', value: 'a2' }] },
  { title: 'B', value: 'b' },
]

function tags(wrapper: any) {
  return wrapper.findAll('.vc-tree-select-selection-item-content').map((tag: any) => tag.text())
}

describe('treeSelect display values', () => {
  it('does not scan all the values again for each of them', async () => {
    const size = 100
    let reads = 0
    const getValues = () => Array.from({ length: size }, (_, index) => ({
      label: `Label ${index}`,
      get value() {
        reads += 1
        return `missing-${index}`
      },
    }))

    const wrapper = mount(TreeSelect as any, {
      props: { treeData, treeCheckable: true, labelInValue: true, showCheckedStrategy: SHOW_CHILD, value: [], maxTagCount: 1 },
    })
    reads = 0
    await wrapper.setProps({ value: getValues() })
    expect(tags(wrapper)[0]).toBe('Label 0')
    // One scan per value needs `size * size / 2` reads
    expect(reads).toBeLessThan(size * 10)
    wrapper.unmount()
  })

  it('looks the current value up once for the values missing in the tree', async () => {
    const size = 100
    const isArray = vi.spyOn(Array, 'isArray')
    const wrapper = mount(TreeSelect as any, {
      props: { treeData: [], multiple: true, value: [], maxTagCount: 1 },
    })
    const value = Array.from({ length: size }, (_, index) => `missing-${index}`)
    isArray.mockClear()
    await wrapper.setProps({ value })
    // `toArray` was called with the whole value for each missing one
    expect(isArray.mock.calls.filter(([arg]) => Array.isArray(arg) && arg.length === size).length).toBeLessThan(10)
    isArray.mockRestore()
    expect(tags(wrapper)[0]).toBe('missing-0')
    wrapper.unmount()
  })

  it('uses the label of the first duplicated value', () => {
    const wrapper = mount(TreeSelect as any, {
      props: {
        treeData,
        multiple: true,
        labelInValue: true,
        value: [
          { value: 'x', label: 'First' },
          { value: 'x', label: 'Second' },
          { value: 1, label: 'Number' },
          { value: '1', label: 'String' },
        ],
      },
    })
    expect(tags(wrapper)).toEqual(['First', 'Number', 'String'])
    wrapper.unmount()
  })

  it('gives `treeTitleRender` the parent that is shown for its children', () => {
    const treeTitleRender = vi.fn((node: any) => `${node.title}!`)
    const wrapper = mount(TreeSelect as any, {
      props: { treeData, treeCheckable: true, showCheckedStrategy: SHOW_PARENT, value: ['a1', 'a2'], treeTitleRender },
    })
    expect(tags(wrapper)).toEqual(['A!'])
    expect(treeTitleRender.mock.calls.every(([node]) => !!node)).toBe(true)
    wrapper.unmount()
  })

  it('keeps the labels of missing values with treeCheckStrictly', async () => {
    const onChange = vi.fn()
    const wrapper = mount(TreeSelect as any, {
      props: {
        treeData,
        treeCheckable: true,
        treeCheckStrictly: true,
        onChange,
        value: [
          { value: 'gone', label: 'Gone' },
          { value: 'a1' },
          { value: 'no-label' },
        ],
      },
    })
    expect(tags(wrapper)).toEqual(['Gone', 'no-label', 'A1'])

    await wrapper.findAll('.vc-tree-select-selection-item-remove')[2].trigger('click')
    await nextTick()
    expect(onChange.mock.calls[0][0]).toEqual([
      { value: 'gone', label: 'Gone', halfChecked: undefined, disabled: undefined },
      { value: 'no-label', label: undefined, halfChecked: undefined, disabled: undefined },
    ])
    wrapper.unmount()
  })
})
