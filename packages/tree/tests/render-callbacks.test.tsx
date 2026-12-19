import type { SwitcherIconRender } from '../src'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Tree from '../src'

const treeData = [{ key: 'a', title: 'a', children: [{ key: 'b', title: 'b' }, { key: 'c', title: 'c' }] }]

describe('tree render callbacks', () => {
  it('run for all nodes when the selection changes, as they may read plain state', async () => {
    let current: any
    const isChild = (node: any) => current === 'a' && node.key !== 'a'
    const wrapper = mount(() => (
      <Tree
        virtual={false}
        defaultExpandAll
        treeData={treeData}
        filterTreeNode={isChild}
        switcherIcon={(node: any) => isChild({ key: node.eventKey ?? node.data?.key }) ? 'yes' : 'no'}
        onSelect={(_: any, { node }: any) => { current = node.key }}
      />
    ))
    expect(wrapper.findAll('.filter-node')).toHaveLength(0)

    await wrapper.find('.vc-tree-node-content-wrapper').trigger('click')
    expect(wrapper.findAll('.filter-node')).toHaveLength(2)
    expect(wrapper.findAll('.vc-tree-switcher').map(node => node.text())).toEqual(['no', 'yes', 'yes'])
  })

  it('a pure switcher icon only runs for the nodes that changed', async () => {
    const switcherIcon: SwitcherIconRender = vi.fn(() => 'x')
    switcherIcon.pure = true
    const wrapper = mount(() => <Tree virtual={false} defaultExpandAll treeData={treeData} switcherIcon={switcherIcon} />)
    await nextTick()
    const spy = vi.mocked(switcherIcon)
    const perRender = spy.mock.calls.length / 3
    spy.mockClear()

    await wrapper.find('.vc-tree-node-content-wrapper').trigger('click')
    expect(spy.mock.calls.length).toBeLessThanOrEqual(perRender)
  })
})
