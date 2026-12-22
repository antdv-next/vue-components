import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, reactive, shallowRef } from 'vue'
import TreeSelect from '../src'

async function flush() {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve))
  await nextTick()
}

function titles() {
  return Array.from(document.body.querySelectorAll('.vc-tree-select-tree-title')).map(node => node.textContent)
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

  it('shows all nodes again after closing with a search', async () => {
    const treeData = Array.from({ length: 50 }, (_, index) => ({ title: `n${index}`, value: `n${index}` }))
    const wrapper = mountSelect({ treeData, showSearch: true, searchValue: 'n4' })
    await flush()
    expect(titles()).toHaveLength(11)

    await wrapper.setProps({ open: false, searchValue: '' })
    await flush()
    await wrapper.setProps({ open: true })
    await flush()
    expect(titles().slice(0, 3)).toEqual(['n0', 'n1', 'n2'])
    wrapper.unmount()
  })

  it('expands data which was emptied and loaded again while closed', async () => {
    const nextData = [{ title: 'C', value: 'c', children: [{ title: 'C1', value: 'c1' }] }]
    const wrapper = mountSelect({ treeDefaultExpandAll: true })
    await flush()
    await wrapper.setProps({ open: false })
    await flush()
    await wrapper.setProps({ treeData: [] })
    await flush()
    await wrapper.setProps({ treeData: nextData })
    await flush()
    await wrapper.setProps({ open: true })
    await flush()
    expect(titles()).toEqual(['C', 'C1'])
    wrapper.unmount()
  })

  it.each(['treeTitleRender', 'treeIcon', 'switcherIcon'])('does not call %s with nodes removed while closed', async (name) => {
    const errorHandler = vi.fn()
    const store = shallowRef<Record<string, { text: string }>>({ a: { text: 'A' }, b: { text: 'B' } })
    const open = shallowRef(true)
    const wrapper = mount(() => (
      <TreeSelect
        open={open.value}
        treeData={Object.keys(store.value).map(value => ({ title: value, value }))}
        showTreeIcon
        {...{ [name]: (node: any) => store.value[node.value ?? node.data.value].text } as any}
      />
    ), { attachTo: document.body, global: { config: { errorHandler } } })
    await flush()

    open.value = false
    await flush()
    store.value = { b: { text: 'B' }, c: { text: 'C' } }
    await flush()
    expect(errorHandler).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('unmounts the title of a node removed while closed', async () => {
    const errorHandler = vi.fn()
    const store = shallowRef<Record<string, { text: string }>>({ a: { text: 'A' }, b: { text: 'B' } })
    const Title = defineComponent({
      props: { id: { type: String, required: true } },
      setup: props => () => store.value[props.id].text,
    })
    const open = shallowRef(true)
    const wrapper = mount(() => (
      <TreeSelect
        open={open.value}
        treeData={Object.keys(store.value).map(value => ({ title: <Title id={value} />, value }))}
      />
    ), { attachTo: document.body, global: { config: { errorHandler } } })
    await flush()
    expect(titles()).toEqual(['A', 'B'])

    open.value = false
    await flush()
    store.value = { b: { text: 'B' }, c: { text: 'C' } }
    await flush()
    expect(errorHandler).not.toHaveBeenCalled()

    open.value = true
    await flush()
    expect(titles()).toEqual(['B', 'C'])
    wrapper.unmount()
  })

  it('keeps the disabled state of `maxCount` when a node comes back while closed', async () => {
    const parent = { title: 'P', value: 'p', children: ['p1', 'p2', 'p3', 'p4'].map(value => ({ title: value, value })) }
    const other = { title: 'Q', value: 'q' }
    const wrapper = mountSelect({ treeData: [parent, other], treeCheckable: true, maxCount: 3, value: [] })
    await flush()
    await wrapper.setProps({ open: false })
    await wrapper.setProps({ treeData: [other], value: ['q'] })
    await flush()
    await wrapper.setProps({ treeData: [parent, other] })
    await flush()
    await wrapper.setProps({ open: true })
    await flush()
    expect(document.body.querySelector('.vc-tree-select-tree-treenode-disabled')!.textContent).toBe('P')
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

    const treeData = Array.from({ length: 20 }, (_, index) => ({ title: `n${index}`, value: `n${index}` }))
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
