import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import TreeSelect, { TreeNode } from '../src'

describe('tree-select nodes from children', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('renders a list of nodes and updates one that keeps its key', async () => {
    const list = ref([{ id: 1, name: 'one' }])
    const wrapper = mount(() => (
      <TreeSelect open value={1} treeDefaultExpandAll>
        <TreeNode key="root" value="root" title="root">
          <>{list.value.map(item => <TreeNode key={item.id} value={item.id} title={item.name} />)}</>
        </TreeNode>
      </TreeSelect>
    ), { attachTo: document.body })
    await nextTick()
    const titles = () => [...document.querySelectorAll('[class$="-tree-title"]')].map(node => node.textContent)
    expect(titles()).toEqual(['root', 'one'])

    list.value = [{ id: 1, name: 'uno' }]
    await nextTick()
    await nextTick()
    expect(titles()).toEqual(['root', 'uno'])
    expect(wrapper.html()).toContain('uno')
    wrapper.unmount()
  })
})
