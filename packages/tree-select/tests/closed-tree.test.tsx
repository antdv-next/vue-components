import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'
import TreeSelect from '../src'

async function flush() {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve))
  await nextTick()
}

function titles() {
  return Array.from(document.body.querySelectorAll('.vc-tree-select-tree-title')).map(node => node.textContent)
}

/** A list of nodes which counts how many times their `value` is read */
function countNodes(size: number, prefix: string) {
  const reads = { value: 0 }
  const treeData = Array.from({ length: size }, (_, index) => {
    const node = { title: `${prefix}${index}` }
    return Object.defineProperty(node, 'value', {
      enumerable: true,
      get() {
        reads.value += 1
        return `${prefix}${index}`
      },
    })
  })
  return { reads, treeData }
}

const treeData = [
  { title: 'A', value: 'a', children: [{ title: 'A1', value: 'a1', children: [{ title: 'A11', value: 'a11' }] }] },
  { title: 'B', value: 'b', children: [{ title: 'B1', value: 'b1' }] },
]

function mountSelect(props: Record<string, any>) {
  return mount(TreeSelect as any, {
    props: { open: true, treeData, ...props },
    attachTo: document.body,
  })
}

describe('treeSelect closed tree', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('does not rebuild the hidden tree when the search is cleared', async () => {
    const { reads, treeData } = countNodes(50, 'n')
    const wrapper = mountSelect({ treeData, showSearch: true, searchValue: 'n4' })
    await flush()
    expect(titles()).toHaveLength(11)

    reads.value = 0
    await wrapper.setProps({ open: false, searchValue: '' })
    await flush()
    expect(reads.value).toBe(0)

    await wrapper.setProps({ open: true })
    await flush()
    expect(titles().slice(0, 3)).toEqual(['n0', 'n1', 'n2'])
    wrapper.unmount()
  })

  it('does not build a hidden tree for new data', async () => {
    // Reads of a select which was never opened
    const base = countNodes(50, 'new')
    const closed = mountSelect({ open: false, treeData: [], value: 'new1' })
    await flush()
    await closed.setProps({ treeData: base.treeData })
    await flush()
    closed.unmount()

    const wrapper = mountSelect({ treeData: countNodes(50, 'old').treeData, value: 'new1' })
    await flush()
    await wrapper.setProps({ open: false })
    await flush()

    const next = countNodes(50, 'new')
    await wrapper.setProps({ treeData: next.treeData })
    await flush()
    expect(next.reads.value).toBe(base.reads.value)
    expect(wrapper.find('.vc-tree-select-content').text()).toBe('new1')

    await wrapper.setProps({ open: true })
    await flush()
    expect(titles().slice(0, 3)).toEqual(['new0', 'new1', 'new2'])
    expect(document.body.querySelector('.vc-tree-select-tree-treenode-selected')!.textContent).toContain('new1')
    wrapper.unmount()
  })

  it('shows nodes changed in place while closed', async () => {
    const data = reactive<any[]>([{ title: 'A', value: 'a' }])
    const wrapper = mountSelect({ treeData: data })
    await flush()
    await wrapper.setProps({ open: false })
    data.push({ title: 'B', value: 'b' })
    data[0].title = 'A next'
    await flush()
    await wrapper.setProps({ open: true })
    await flush()
    expect(titles()).toEqual(['A next', 'B'])
    wrapper.unmount()
  })

  it('restores the expanded nodes after closing with a search', async () => {
    const wrapper = mountSelect({ treeDefaultExpandAll: true, showSearch: true, searchValue: 'a11' })
    await flush()
    expect(titles()).toEqual(['A', 'A1', 'A11'])
    await wrapper.setProps({ open: false, searchValue: '' })
    await flush()
    await wrapper.setProps({ open: true })
    await flush()
    expect(titles()).toEqual(['A', 'A1', 'A11', 'B', 'B1'])
    wrapper.unmount()
  })

  it('does not mix new field names with the old data', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mountSelect({})
    await flush()
    await wrapper.setProps({ open: false })
    await flush()
    errorSpy.mockClear()

    await wrapper.setProps({ treeData: [{ name: 'X', id: 'x' }], fieldNames: { label: 'name', value: 'id' } })
    await flush()
    expect(errorSpy).not.toHaveBeenCalled()
    await wrapper.setProps({ open: true })
    await flush()
    expect(titles()).toEqual(['X'])
    errorSpy.mockRestore()
    wrapper.unmount()
  })

  it('keeps feeding a lazy tree that finishes loading after the popup is closed', async () => {
    let resolveLoad = () => {}
    const loadData = vi.fn(() => new Promise<void>((resolve) => {
      resolveLoad = resolve
    }))
    const wrapper = mountSelect({
      treeData: [{ title: 'A', value: 'a', isLeaf: false }],
      treeExpandedKeys: ['a'],
      treeLoadedKeys: [],
      loadData,
    })
    await flush()
    expect(loadData).toHaveBeenCalledTimes(1)

    await wrapper.setProps({ open: false })
    await wrapper.setProps({ treeData: [{ title: 'A', value: 'a', children: [{ title: 'A1', value: 'a1', isLeaf: true }] }] })
    resolveLoad()
    await flush()
    await flush()
    expect(loadData).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
})

describe('treeSelect filter', () => {
  it('only wraps the nodes given to a custom filter', async () => {
    const legacyFilter = vi.fn((input: string, node: any) => node.title.includes(input) && 'props' in node)
    const wrapper = mountSelect({ showSearch: true, searchValue: 'A1', treeDefaultExpandAll: true, filterTreeNode: legacyFilter })
    await flush()
    expect(titles()).toEqual(['A', 'A1', 'A11'])
    expect(legacyFilter.mock.calls[0]).toEqual(['A1', expect.objectContaining({ value: 'a' })])

    const { treeData } = countNodes(20, 'n')
    const copies = vi.fn()
    treeData.forEach((node) => {
      Object.defineProperty(node, 'extra', { enumerable: true, get: copies })
    })
    await wrapper.setProps({ treeData, filterTreeNode: undefined, searchValue: 'N19' })
    await flush()
    expect(titles()).toEqual(['n19'])
    // Only the matched node is copied
    expect(copies.mock.calls.length).toBeLessThan(5)
    wrapper.unmount()
    document.body.innerHTML = ''
  })
})
