import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import TreeSelect from '../src'

async function flush() {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve))
  await nextTick()
}

const treeData = [
  { title: 'A', value: 'a', children: [{ title: 'A1', value: 'a1', children: [{ title: 'A11', value: 'a11' }] }] },
  { title: 'B', value: 'b', children: [{ title: 'B1', value: 'b1' }] },
]

function titles() {
  return Array.from(document.body.querySelectorAll('.vc-tree-select-tree-title')).map(node => node.textContent)
}

function mountSelect(props: Record<string, any>) {
  return mount(TreeSelect as any, {
    props: { open: true, treeData, ...props },
    attachTo: document.body,
  })
}

describe('treeSelect treeDefaultExpandAll', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('expands every node, and still collapses on click', async () => {
    const onTreeExpand = vi.fn()
    const wrapper = mountSelect({ treeDefaultExpandAll: true, onTreeExpand })
    await flush()
    expect(titles()).toEqual(['A', 'A1', 'A11', 'B', 'B1'])

    ;(document.body.querySelectorAll('.vc-tree-select-tree-switcher')[0] as HTMLElement).click()
    await flush()
    await new Promise(resolve => setTimeout(resolve, 50))
    expect(onTreeExpand).toHaveBeenCalledTimes(1)
    expect(onTreeExpand.mock.calls[0][0]).toEqual(expect.arrayContaining(['a1', 'b']))
    expect(onTreeExpand.mock.calls[0][0]).not.toContain('a')
    expect(titles()).toEqual(['A', 'B', 'B1'])
    wrapper.unmount()
  })

  it('expands every node of data that arrives later', async () => {
    const wrapper = mountSelect({ treeDefaultExpandAll: true, treeData: [] })
    await flush()
    await wrapper.setProps({ treeData })
    await flush()
    expect(titles()).toEqual(['A', 'A1', 'A11', 'B', 'B1'])
    wrapper.unmount()
  })

  it('stays expanded after a search is cleared', async () => {
    const wrapper = mountSelect({ treeDefaultExpandAll: true, showSearch: true, searchValue: '' })
    await flush()
    await wrapper.setProps({ searchValue: 'a11' })
    await flush()
    expect(titles()).toEqual(['A', 'A1', 'A11'])
    await wrapper.setProps({ searchValue: '' })
    await flush()
    expect(titles()).toEqual(['A', 'A1', 'A11', 'B', 'B1'])
    wrapper.unmount()
  })

  it('expands data that arrives after a search was cleared', async () => {
    const wrapper = mountSelect({ treeDefaultExpandAll: true, showSearch: true, searchValue: 'a11', treeData: [] })
    await flush()
    await wrapper.setProps({ searchValue: '' })
    await flush()
    await wrapper.setProps({ treeData })
    await flush()
    expect(titles()).toEqual(['A', 'A1', 'A11', 'B', 'B1'])
    wrapper.unmount()
  })

  it('gives way to explicit keys', async () => {
    const controlled = mountSelect({ treeDefaultExpandAll: true, treeExpandedKeys: ['b'] })
    await flush()
    expect(titles()).toEqual(['A', 'B', 'B1'])
    controlled.unmount()
    document.body.innerHTML = ''

    const initial = mountSelect({ treeDefaultExpandAll: true, treeDefaultExpandedKeys: ['b'] })
    await flush()
    expect(titles()).toEqual(['A', 'B', 'B1'])
    initial.unmount()
  })

  it('collapses every node by default', async () => {
    const wrapper = mountSelect({})
    await flush()
    expect(titles()).toEqual(['A', 'B'])
    wrapper.unmount()
  })
})
