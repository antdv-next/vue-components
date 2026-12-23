import { afterEach, describe, expect, it, vi } from 'vitest'
import { isVNode } from 'vue'
import TreeSelect, { SHOW_PARENT, TreeNode } from '../src'
import { clickNode, isVapor, mountSelect, prefix, query } from './util'

/** Reads a node like code did that was written for the nodes of the old `onChange` */
function read(node: any): any {
  return [node.props.value, ...node.children.default().map(read)]
}

describe('treeSelect legacy info', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('gives `onChange` the nodes, and warns about them', async () => {
    const warn = vi.spyOn(console, 'error').mockImplementation(() => {})
    const onChange = vi.fn()
    const wrapper = await mountSelect({ treeCheckable: true, showCheckedStrategy: SHOW_PARENT, open: true, treeDefaultExpandAll: true, onChange })
    await clickNode('A1')
    const extra = onChange.mock.lastCall![2]
    expect(warn).not.toHaveBeenCalled()

    const { triggerNode, allCheckedNodes } = extra
    expect(warn.mock.calls.join()).toContain('`triggerNode` is deprecated')
    expect(warn.mock.calls.join()).toContain('`allCheckedNodes` is deprecated')

    expect(isVNode(triggerNode)).toBe(!isVapor)
    expect(triggerNode.type).toBe(TreeNode)
    expect(triggerNode.props).toMatchObject({ title: 'A1', value: 'a1' })
    expect(read(triggerNode)).toEqual(['a1', ['a11'], ['a12']])
    // Only checked nodes count as children
    expect(allCheckedNodes.map(({ pos, node, children }: any) => [pos, node.props.value, children.map((child: any) => child.pos)]))
      .toEqual([['0-0-0', 'a1', ['0-0-0-0', '0-0-0-1']]])
    expect(allCheckedNodes[0].node).toBe(triggerNode)
    // The same ones each time
    expect(extra.triggerNode).toBe(triggerNode)
    wrapper.unmount()
  })

  it('has no positions for a strict check or a tag that is removed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const onChange = vi.fn()
    const treeData = [{ value: 'x', key: 'x', title: 'X' }, { value: 'y', key: 'y', title: 'Y' }, { value: 'z', title: 'Z' }]
    const wrapper = await mountSelect({ treeCheckable: true, treeCheckStrictly: true, open: true, treeData, defaultValue: [{ value: 'y' }], onChange })
    await clickNode('X')
    // In the order they were checked
    expect(onChange.mock.lastCall![2].allCheckedNodes.map(({ props, key }: any) => [props.value, key])).toEqual([['y', 'y'], ['x', 'x']])

    await wrapper.setProps({ treeCheckStrictly: false })
    query(`.${prefix}-selection-item-remove`).click()
    const { allCheckedNodes, triggerNode, triggerValue, checked } = onChange.mock.lastCall![2]
    expect(checked).toBe(false)
    expect(triggerNode.props.value).toBe(triggerValue)
    expect(allCheckedNodes).toHaveLength(1)
    expect(allCheckedNodes[0].props.value).not.toBe(triggerValue)
    wrapper.unmount()
  })

  it('warns when the `props` of a selected node are read', async () => {
    const warn = vi.spyOn(console, 'error').mockImplementation(() => {})
    const onSelect = vi.fn()
    const wrapper = await mountSelect({ open: true, onSelect })
    await clickNode('B')
    const node = onSelect.mock.lastCall![1]
    expect(warn).not.toHaveBeenCalled()
    expect(node.props).toBe(node)
    expect(warn.mock.calls.join()).toContain('`props` access')
    wrapper.unmount()
  })

  it('has the constants and TreeNode on the component', () => {
    expect((TreeSelect as any).name ?? (TreeSelect as any).__name).toBe('TreeSelect')
    expect(TreeSelect).toMatchObject({ TreeNode, SHOW_ALL: 'SHOW_ALL', SHOW_PARENT: 'SHOW_PARENT', SHOW_CHILD: 'SHOW_CHILD' })
  })
})
