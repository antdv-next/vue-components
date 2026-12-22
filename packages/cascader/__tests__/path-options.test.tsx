import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'
import Cascader, { SHOW_CHILD } from '../src'
import { toPathOptions, toPathOptionsList } from '../src/utils/treeUtil'

const fieldNames = { label: 'label', value: 'value', key: 'value', children: 'children' }

describe('cascader path options', () => {
  it('does not scan the siblings again for every value', async () => {
    const reads = { value: 0 }
    const size = 200
    const options = [{
      label: 'Parent',
      value: 'parent',
      children: Array.from({ length: size }, (_, index) => ({
        label: `Child ${index}`,
        get value() {
          reads.value += 1
          return index
        },
      })),
    }]
    const values = options[0].children.map((_, index) => ['parent', index])

    const wrapper = mount(Cascader, {
      props: {
        options,
        checkable: true,
        showCheckedStrategy: SHOW_CHILD,
        maxTagCount: 1,
        value: values.slice(0, -1),
      },
    })

    reads.value = 0
    await wrapper.setProps({ value: values })
    expect(wrapper.find('.vc-cascader-selection-item').text()).toContain('Child 0')
    // Scanning the siblings per value needs `size * size / 2` reads for each pass
    expect(reads.value).toBeLessThan(size * 10)
    wrapper.unmount()
  })

  it('finds the same options as looking up one value', () => {
    const options: any[] = [
      { value: 1, label: 'number', children: [{ value: 'x', label: 'first' }, { value: 'x', label: 'second' }] },
      { value: '1', label: 'string', children: [{ value: 'x', label: 'string x' }] },
      { value: 'empty', label: 'empty', children: [] },
    ]
    const values: any[] = [[1], ['1'], [1, 'x'], ['1', 'x'], ['empty', 'x'], ['gone', 'x', 'y'], [], ['x', 1], [undefined]]

    const list = toPathOptionsList(values, options, fieldNames)
    expect(list).toEqual(values.map(value => toPathOptions(value, options, fieldNames)))
    expect(list[2].map(({ option }) => option?.label)).toEqual(['number', 'first'])
    expect(list[3].map(({ option }) => option?.label)).toEqual(['string', 'string x'])
  })

  it('follows options changed in place', async () => {
    const options = reactive<any[]>([
      { name: 'A', id: 'a', items: [{ name: 'A1', id: 'a1' }] },
    ])
    const onChange = vi.fn()
    const wrapper = mount(Cascader, {
      props: {
        options,
        onChange,
        checkable: true,
        checkStrictly: true,
        fieldNames: { label: 'name', value: 'id', children: 'items' },
        value: [['a', 'a1'], ['a', 'a2'], ['b']],
      },
    })
    const tags = () => wrapper.findAll('.vc-cascader-selection-item-content').map(tag => tag.text())
    expect(tags()).toEqual(['a2', 'b', 'A1'])

    options[0].items[0].name = 'A1 next'
    await nextTick()
    expect(tags()).toEqual(['a2', 'b', 'A1 next'])

    await wrapper.findAll('.vc-cascader-selection-item-remove')[1].trigger('click')
    expect(onChange.mock.calls[0][0]).toEqual([['a', 'a2'], ['a', 'a1']])
    expect(onChange.mock.calls[0][1].map((path: any[]) => path.map(option => option?.name)))
      .toEqual([['A', undefined], ['A', 'A1 next']])
    wrapper.unmount()
  })
})
