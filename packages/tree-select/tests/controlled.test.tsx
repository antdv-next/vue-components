import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import TreeSelect from '../src'

const treeData = ['a', 'b'].map(value => ({ value, title: value }))

describe('treeSelect with a bound value', () => {
  it('keeps the value when the change is not handled', async () => {
    const onChange = vi.fn()
    const wrapper = mount(() => <TreeSelect open multiple treeData={treeData} value={['a']} onChange={onChange} />, { attachTo: document.body })
    await nextTick()
    const tags = () => wrapper.findAll('.vc-tree-select-selection-item-content').map(tag => tag.text())
    expect(tags()).toEqual(['a'])
    document.querySelectorAll<HTMLElement>('.vc-tree-select-tree-node-content-wrapper')[1].click()
    await nextTick()
    expect(onChange.mock.calls[0][0]).toEqual(['a', 'b'])
    expect(tags()).toEqual(['a'])
    wrapper.unmount()
  })
})
