import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import TreeSelect, { TreeNode } from '../src'
import { clickNode, flush, tags, titles, treeNode } from './util'

// `<TreeNode>` as child elements only works in the Virtual DOM: a slot of Vapor carries no data
describe.skipIf((TreeSelect as any).__vapor)('tree-select nodes from children', () => {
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

  it('reads the props and children of the nodes, unless there is `treeData`', async () => {
    const onChange = vi.fn()
    const data = ref<any[]>()
    const wrapper = mount(() => (
      <TreeSelect open treeCheckable treeDefaultExpandAll treeData={data.value} onChange={onChange}>
        <TreeNode key="p" value="p" title="Parent">
          <TreeNode key="c1" value="c1" title="Child" is-leaf />
          <TreeNode key="c2" value="c2" title="Off" disabled />
        </TreeNode>
        text
      </TreeSelect>
    ), { attachTo: document.body })
    await flush()
    expect(titles()).toEqual(['Parent', 'Child', 'Off'])
    expect(treeNode('Off').className).toContain('treenode-disabled')
    await clickNode('Parent')
    expect(onChange.mock.lastCall![0]).toEqual(['c1'])
    expect(tags()).toEqual(['Child'])

    data.value = [{ value: 'x', title: 'X' }]
    await flush()
    expect(titles()).toEqual(['X'])
    data.value = undefined
    await flush()
    expect(titles()).toContain('Parent')
    wrapper.unmount()
  })
})
