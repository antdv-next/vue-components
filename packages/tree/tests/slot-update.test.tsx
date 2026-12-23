import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import Tree, { TreeNode } from '../src'

// `<TreeNode>` as child elements only works in the Virtual DOM: a slot of Vapor carries no data
const isVapor = !!(Tree as any).__vapor

describe.skipIf(isVapor)('tree nodes from children', () => {
  it('updates a node that keeps its key, and keeps the expanded keys', async () => {
    const state = ref({ title: 'one', child: 'child', disabled: false })
    const wrapper = mount(() => (
      <Tree virtual={false} defaultExpandedKeys={['1']}>
        <TreeNode key="1" title={state.value.title} disabled={state.value.disabled}>
          <TreeNode key="1-1" title={state.value.child} />
        </TreeNode>
        <TreeNode key="2" title="closed">
          <TreeNode key="2-1" title="hidden" />
        </TreeNode>
      </Tree>
    ))
    const titles = () => wrapper.findAll('.vc-tree-title').map(node => node.text())
    expect(titles()).toEqual(['one', 'child', 'closed'])

    state.value = { title: 'uno', child: 'nested', disabled: true }
    await nextTick()
    expect(titles()).toEqual(['uno', 'nested', 'closed'])
    expect(wrapper.findAll('.vc-tree-treenode-disabled').length).toBeGreaterThan(0)
  })

  it('reads props the way a template writes them', () => {
    const wrapper = mount(() => (
      <Tree virtual={false} checkable>
        <TreeNode key="1" title="one" {...{ 'disable-checkbox': '' }} />
      </Tree>
    ))
    expect(wrapper.find('.vc-tree-checkbox').classes()).toContain('vc-tree-checkbox-disabled')
  })
})
