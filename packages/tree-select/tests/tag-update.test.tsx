import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import TreeSelect from '../src'

function mountSelect(props: Record<string, any>) {
  const updates = vi.fn()
  const wrapper = mount(TreeSelect as any, {
    props: { treeCheckable: true, ...props },
    global: {
      mixins: [{
        updated(this: any) {
          if (this.$options.name === 'OverflowItem' && this.item) {
            updates(this.item.value)
          }
        },
      }],
    },
  })
  const tags = () => wrapper.findAll('.vc-tree-select-selection-item').map(tag => tag.text().replace('×', ''))
  return { wrapper, updates, tags }
}

const treeData = Array.from({ length: 30 }, (_, index) => ({ value: index, title: `Label ${index}` }))
const values = treeData.map(({ value }) => value)

describe('treeSelect tag update', () => {
  it('does not update the other tags when a value is added or removed', async () => {
    const { wrapper, updates, tags } = mountSelect({ treeData, value: values.slice(0, 20) })
    await nextTick()

    updates.mockClear()
    await wrapper.setProps({ value: values.slice(0, 21) })
    expect(tags()).toHaveLength(21)
    expect(updates).toHaveBeenCalledTimes(0)

    await wrapper.setProps({ value: values.slice(0, 20) })
    expect(tags()).toHaveLength(20)
    expect(updates).toHaveBeenCalledTimes(0)
    wrapper.unmount()
  })

  it('updates the tags whose node changed', async () => {
    const { wrapper, tags } = mountSelect({ treeData: treeData.slice(0, 3), value: [0, 1, 2] })
    await wrapper.setProps({ treeData: [{ value: 0, title: 'Next', disabled: true }, treeData[1], { value: 2 }] })
    expect(tags()).toEqual(['Next', 'Label 1', '2'])
    expect(wrapper.findAll('.vc-tree-select-selection-item-disabled')).toHaveLength(1)
    wrapper.unmount()
  })

  it('refreshes a custom render which reads state that is not reactive', async () => {
    let count = 1
    const { wrapper, tags } = mountSelect({
      treeData,
      value: [0],
      tagRender: ({ value }: any) => <span class="vc-tree-select-selection-item">{`${value} of ${count}`}</span>,
    })
    expect(tags()).toEqual(['0 of 1'])
    count = 2
    await wrapper.setProps({ value: [0, 1] })
    expect(tags()).toEqual(['0 of 2', '1 of 2'])
    wrapper.unmount()

    const kebab = mountSelect({ treeData, 'value': [0], 'remove-icon': () => `${count}` })
    count = 3
    await kebab.wrapper.setProps({ value: [0, 1] })
    expect(kebab.tags()).toEqual(['Label 03', 'Label 13'])
    kebab.wrapper.unmount()
  })
})
