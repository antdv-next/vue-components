import createNode from '@v-c/util/dist/createNode'
import { resetWarned } from '@v-c/util/dist/warning'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import TreeSelect, { SHOW_PARENT, TreeNode } from '../../src'
import { clickNode, createTreeData, flush, prefix, press, query, queryAll, tags, texts, titles, type } from '../util'
import Host from './Host.vue'
import Label from './Label.vue'

function mountSelect(props: Record<string, any> = {}, slots?: any) {
  return mountVapor(TreeSelect, { treeData: createTreeData(), virtual: false, ...props }, slots)
}

const content = () => query(`.${prefix}-content`)

function el(tag: string, text: any) {
  return Object.assign(document.createElement(tag), { textContent: String(text) })
}

describe('tree select in a plain Vapor app', () => {
  afterEach(() => vi.restoreAllMocks())

  it('opens, selects by mouse and keyboard, and closes', async () => {
    const onChange = vi.fn()
    const onPopupVisibleChange = vi.fn()
    mountSelect({ onChange, onPopupVisibleChange, placeholder: 'pick' })
    expect(query(`.${prefix}-placeholder`).textContent).toBe('pick')
    query(`.${prefix}`).dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
    await flush()
    expect(titles()).toEqual(['A', 'B'])
    await clickNode('B')
    expect(onChange.mock.calls[0]).toEqual(['b', ['B'], expect.objectContaining({ triggerValue: 'b', selected: true })])
    expect(content().textContent).toBe('B')

    await press('Enter')
    await press('ArrowDown')
    await press('ArrowRight')
    expect(titles()).toEqual(['A', 'A1', 'A2', 'B'])
    await press('ArrowDown')
    await press('Enter')
    expect(onChange.mock.lastCall![0]).toBe('a1')
    expect(onPopupVisibleChange.mock.calls).toEqual([[true], [false], [true], [false]])
  })

  it('updates in place, from the data too', async () => {
    const { state, instance, host } = mountVapor(Host, { show: true, options: { open: true } })
    await flush()
    const root = query(`.${prefix}`)
    const input = query('input')
    const tag = query(`.${prefix}-selection-item`)
    const node = query(`.${prefix}-tree-treenode[role]`)
    expect(tags()).toEqual(['A1'])
    expect(titles()).toEqual(['A', 'A1', 'A2', 'B'])

    await clickNode('B')
    expect(instance.value).toEqual(['a1', 'b'])
    instance.treeData[0].children[0].title = 'New'
    instance.treeData.push({ title: 'C', value: 'c' })
    await flush()
    expect(tags()).toEqual(['New', 'B'])
    expect(titles()).toEqual(['A', 'New', 'A2', 'B', 'C'])
    expect([query(`.${prefix}`), query('input'), query(`.${prefix}-selection-item`), query(`.${prefix}-tree-treenode[role]`)])
      .toEqual([root, input, tag, node])

    state.options = { open: true, showCheckedStrategy: SHOW_PARENT, maxCount: undefined }
    await flush()
    await clickNode('A')
    expect(instance.value).toEqual(['b', 'a'])
    query(`.${prefix}-clear`).click()
    await flush()
    expect(instance.value).toEqual([])
    expect(tags()).toEqual([])

    instance.select.focus()
    expect(document.activeElement).toBe(input)
    instance.select.blur()
    expect(document.activeElement).toBe(document.body)
    expect(() => instance.select.scrollTo({ key: 'c' })).not.toThrow()

    state.show = false
    await flush()
    expect(host.textContent).toBe('')
    expect(queryAll(`.${prefix}, .${prefix}-dropdown`)).toEqual([])
  })

  it('searches, loads and limits', async () => {
    const treeData = ref<any[]>([{ title: 'Lazy', value: 'lazy' }, { title: 'Other', value: 'other', isLeaf: true }])
    const loadData = vi.fn(async (node: any) => {
      treeData.value = [{ ...treeData.value[0], children: [{ title: `${node.title} 1`, value: 'l1', isLeaf: true }] }, treeData.value[1]]
    })
    const { state } = mountSelect({ open: true, multiple: true, showSearch: { treeNodeFilterProp: 'title' }, loadData, maxCount: 1, treeData: treeData.value })
    await flush()
    await clickNode('Lazy', 'switcher')
    state.treeData = treeData.value
    await flush()
    expect(loadData).toHaveBeenCalledTimes(1)
    expect(titles()).toEqual(['Lazy', 'Lazy 1', 'Other'])

    await type('zy 1')
    expect(titles()).toEqual(['Lazy', 'Lazy 1'])
    await clickNode('Lazy 1')
    expect(query<HTMLInputElement>('input').value).toBe('')
    expect(tags()).toEqual(['Lazy 1'])
    expect(texts(`.${prefix}-tree-treenode-disabled .${prefix}-tree-title`)).toEqual(['Lazy', 'Other'])
  })

  it('shows text, DOM nodes and components of render functions', async () => {
    const count = { alive: 0 }
    const { state, instance } = mountSelect({
      open: true,
      multiple: true,
      value: ['a', 'b', 'gone'],
      treeIcon: ({ data }: any) => el('b', data.value),
      showTreeIcon: true,
      switcherIcon: ({ expanded }: any) => expanded ? '-' : '+',
      treeTitleRender: (node: any) => createNode(Label, () => ({ text: node.title ?? node.value, count })),
      popupRender: (menu: any) => [el('header', 'top'), menu],
    })
    await flush()
    expect(instance).toBeTruthy()
    expect(texts(`.${prefix}-tree-iconEle b`)).toEqual(['a', 'b'])
    expect(query(`.${prefix}-tree-switcher`).textContent).toBe('+')
    expect(texts(`.${prefix}-tree-title .label`)).toEqual(['A', 'B'])
    expect(texts(`.${prefix}-selection-item-content .label`)).toEqual(['gone', 'A', 'B'])
    expect(query(`.${prefix}-dropdown header`).textContent).toBe('top')
    expect(count.alive).toBe(5)

    // The label of a node which is gone can still be created
    const label = query(`.${prefix}-selection-item-content .label`)
    state.treeData = [createTreeData()[1]]
    await flush()
    expect([...texts(`.${prefix}-selection-item-content .label`)].sort()).toEqual(['B', 'a', 'gone'])
    state.value = ['b']
    await flush()
    expect(texts(`.${prefix}-selection-item-content .label`)).toEqual(['B'])
    expect(label.isConnected).toBe(false)
    expect(count.alive).toBe(2)

    state.treeTitleRender = (node: any) => `text ${node?.title}`
    await flush()
    expect(titles()).toEqual(['text B'])
    expect(tags()).toEqual(['text B'])
    expect(count.alive).toBe(0)
  })

  it('gives the components of a title what is provided', async () => {
    const { state } = mountVapor(Host, { show: true, options: { open: true, treeTitleRender: (node: any) => createNode(Label, () => ({ text: node?.title })) } })
    await flush()
    expect(titles()).toEqual(['Apx', 'A1px', 'A2px', 'Bpx'])
    expect(tags()).toEqual(['A1px'])
    await clickNode('Bpx')
    expect(tags()).toEqual(['A1px', 'Bpx'])
    state.show = false
    await flush()
    expect(queryAll('.label')).toEqual([])
  })

  it('creates a tag again only if its title changes', async () => {
    const treeTitleRender = (node: any) => el('i', node?.title)
    const { state } = mountSelect({ open: true, multiple: true, value: ['a'], treeTitleRender })
    await flush()
    const tag = () => query(`.${prefix}-selection-item i`)
    const first = tag()
    state.value = ['a', 'b']
    await flush()
    expect(tags()).toEqual(['A', 'B'])
    expect(tag()).toBe(first)
  })

  it('passes the data to a title that is a function, and shows it in both places', async () => {
    mountSelect({ open: true, value: 'x', treeData: [{ title: (data: any) => el('u', data.name), name: 'X', value: 'x' }] })
    await flush()
    expect(query(`.${prefix}-tree-title u`).textContent).toBe('X')
    expect(content().querySelector('u')!.textContent).toBe('X')
  })

  it('gives `onChange` nodes that read like vnodes', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const onChange = vi.fn()
    mountSelect({ open: true, treeCheckable: true, treeDefaultExpandAll: true, onChange })
    await flush()
    await clickNode('A1')
    const { triggerNode, allCheckedNodes } = onChange.mock.lastCall![2]
    expect(triggerNode).toMatchObject({ type: TreeNode, key: null, props: { title: 'A1', value: 'a1' } })
    expect(triggerNode.children.default().map(({ props }: any) => props.value)).toEqual(['a11', 'a12'])
    expect(allCheckedNodes).toHaveLength(1)
    expect(allCheckedNodes[0].node).toBe(triggerNode)
  })

  it('warns about child elements, which it does not read', async () => {
    resetWarned()
    const warn = vi.spyOn(console, 'error').mockImplementation(() => {})
    mountSelect({ treeData: undefined, open: true, notFoundContent: () => el('p', 'none') }, { default: () => createNode(TreeNode, () => ({ value: 'a' })) })
    await flush()
    expect(warn.mock.calls.join()).toContain('treeData')
    expect(titles()).toEqual([])
    expect(query(`.${prefix}-empty p`).textContent).toBe('none')
  })
})
