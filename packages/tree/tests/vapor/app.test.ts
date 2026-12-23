import createNode from '@v-c/util/dist/createNode'
import { resetWarned } from '@v-c/util/dist/warning'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Tree from '../../src'
import Label from './Label.vue'

function createData(): any[] {
  return [
    { key: 'a', title: 'A', children: [
      { key: 'a-0', title: 'A0', children: [{ key: 'a-0-0', title: 'A00' }] },
      { key: 'a-1', title: 'A1' },
    ] },
    { key: 'b', title: 'B' },
  ]
}

function el(text: string, tag = 'i') {
  return Object.assign(document.createElement(tag), { textContent: text })
}

function mountTree(props: Record<string, any> = {}, slots?: any) {
  const res = mountVapor(Tree, { virtual: false, treeData: createData(), ...props }, slots)
  const nodes = () => [...res.host.querySelectorAll<HTMLElement>('[role="treeitem"]')]
  const titleOf = (item: HTMLElement) => item.querySelector('.vc-tree-title')!.textContent
  const node = (title: string) => nodes().find(item => titleOf(item) === title)!
  return {
    ...res,
    nodes,
    node,
    titles: () => nodes().map(titleOf),
    list: () => res.host.querySelector<HTMLElement>('[role="tree"]')!,
    click: async (title: string, part = 'node-content-wrapper') => {
      node(title).querySelector<HTMLElement>(`.vc-tree-${part}`)!.click()
      await nextTick()
    },
  }
}

describe('tree in a plain Vapor app', () => {
  let warn: any
  beforeEach(() => {
    resetWarned()
    warn = vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('renders `treeData` and follows its props', async () => {
    const { host, state, titles, node, nodes } = mountTree({
      'checkable': true,
      'defaultExpandedKeys': ['a'],
      'defaultCheckedKeys': ['b'],
      'className': 'mine',
      'aria-label': 'files',
      'data-x': '1',
    })
    const root = host.firstElementChild as HTMLElement
    expect(root.className).toBe('vc-tree mine')
    expect(titles()).toEqual(['A', 'A0', 'A1', 'B'])
    expect(node('A').getAttribute('aria-expanded')).toBe('true')
    expect(node('B').className).toBe('vc-tree-treenode vc-tree-treenode-checkbox-checked vc-tree-treenode-leaf-last vc-tree-treenode-leaf')
    expect(host.querySelector('[role="tree"]')!.getAttribute('aria-label')).toBe('files')

    const kept = node('B')
    state.treeData = [{ key: 'b', title: 'B2' }, { key: 'c', title: 'C', disabled: true }]
    await nextTick()
    expect(titles()).toEqual(['B2', 'C'])
    expect(nodes()[0]).toBe(kept)
    expect(node('C').getAttribute('aria-disabled')).toBe('true')

    state.checkable = false
    state.className = undefined
    state['data-y'] = '2'
    delete state['aria-label']
    await nextTick()
    expect(host.querySelector('.vc-tree-checkbox')).toBeNull()
    expect(root.className).toBe('vc-tree')
    expect(host.querySelector<HTMLElement>('[role="tree"]')!.dataset.y).toBe('2')
    expect(host.querySelector('[role="tree"]')!.hasAttribute('aria-label')).toBe(false)
    expect(warn).not.toHaveBeenCalled()
  })

  it('follows changes inside reactive data', async () => {
    const data = reactive(createData())
    const { titles } = mountTree({ treeData: data, defaultExpandedKeys: ['a'] })
    data[1].title = 'changed'
    data[0].children.push({ key: 'a-2', title: 'A2' })
    await nextTick()
    expect(titles()).toEqual(['A', 'A0', 'A1', 'A2', 'changed'])
  })

  it('expands, selects and checks', async () => {
    const onExpand = vi.fn()
    const onSelect = vi.fn()
    const onCheck = vi.fn()
    const { state, titles, node, click } = mountTree({ checkable: true, onExpand, onSelect, onCheck })
    await click('A', 'switcher')
    expect(titles()).toEqual(['A', 'A0', 'A1', 'B'])
    expect(onExpand).toHaveBeenLastCalledWith(['a'], expect.objectContaining({ expanded: true }))
    await click('A1')
    expect(onSelect).toHaveBeenLastCalledWith(['a-1'], expect.objectContaining({ selected: true, node: expect.objectContaining({ key: 'a-1' }) }))
    expect(node('A1').getAttribute('aria-selected')).toBe('true')
    await click('A0', 'checkbox')
    expect(onCheck.mock.lastCall![0]).toEqual(['a-0', 'a-0-0'])
    expect(node('A').getAttribute('aria-checked')).toBe('mixed')

    state.expandedKeys = []
    state.selectedKeys = ['b']
    state.checkedKeys = ['b']
    await nextTick()
    expect(titles()).toEqual(['A', 'B'])
    expect(node('B').className).toContain('vc-tree-treenode-checkbox-checked vc-tree-treenode-selected')
    await click('A', 'switcher')
    expect(titles()).toEqual(['A', 'B'])
  })

  it('moves with the keyboard, and scrolls by its method', async () => {
    const onActiveChange = vi.fn()
    const { instance, list, node, titles } = mountTree({ onActiveChange })
    list().dispatchEvent(new FocusEvent('focus'))
    await nextTick()
    const press = async (keyCode: number) => {
      list().dispatchEvent(new KeyboardEvent('keydown', { keyCode, bubbles: true } as any))
      await nextTick()
    }
    expect(onActiveChange).toHaveBeenLastCalledWith('a')
    await press(39)
    expect(titles()).toEqual(['A', 'A0', 'A1', 'B'])
    await press(40)
    expect(onActiveChange).toHaveBeenLastCalledWith('a-0')
    expect(node('A0').className).toContain('vc-tree-treenode-active')
    expect(list().getAttribute('aria-activedescendant')).toBe(node('A0').id)

    instance.scrollTo({ key: 'a-0', autoExpand: true })
    await nextTick()
    expect(titles()).toEqual(['A', 'A0', 'A00', 'A1', 'B'])
    expect(typeof instance.onKeyDown).toBe('function')
  })

  it('loads the children of a node', async () => {
    const data = ref<any[]>([{ key: 'p', title: 'P' }, { key: 'q', title: 'Q' }])
    const onLoad = vi.fn()
    const { state, node, titles, click } = mountTree({
      treeData: data.value,
      loadData: async (treeNode: any) => {
        await Promise.resolve()
        state.treeData = state.treeData.map((item: any) => item.key === treeNode.key
          ? { ...item, children: [{ key: 'child', title: 'Child', isLeaf: true }] }
          : item)
      },
      onLoad,
    })
    await click('P', 'switcher')
    expect(node('P').className).toContain('vc-tree-treenode-loading')
    await vi.waitFor(() => expect(titles()).toEqual(['P', 'Child', 'Q']))
    await nextTick()
    expect(node('P').className).not.toContain('loading')
    expect(onLoad).toHaveBeenCalledTimes(1)
    expect(onLoad.mock.calls[0][0]).toEqual(['p'])
  })

  it('drags a node to another place', async () => {
    const onDrop = vi.fn()
    const { host, node } = mountTree({ draggable: true, defaultExpandAll: true, onDrop })
    Object.defineProperty(host.querySelector('.vc-tree-indent-unit')!, 'offsetWidth', { value: 24 })
    const fire = async (target: HTMLElement, type: string, x = 0) => {
      target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x }))
      await nextTick()
    }
    await fire(node('B'), 'dragstart')
    expect(node('B').className).toContain('dragging')
    await fire(node('A00'), 'dragenter')
    await fire(node('A00'), 'dragover', 30)
    const target = node('A00')
    expect(target.className).toContain('drop-target')
    expect(target.querySelector<HTMLElement>('.vc-tree-node-content-wrapper > div')!.style.left).toBe('24px')
    await fire(target, 'drop')
    await fire(node('B'), 'dragend')
    expect(onDrop.mock.calls[0][0]).toMatchObject({ dropPosition: 0, dropToGap: false, dragNodesKeys: ['b'] })
    expect(host.querySelector('.drop-target, .dragging')).toBeNull()
  })

  it('shows components, functions and DOM nodes in the nodes', async () => {
    const count = ref(0)
    const gone = vi.fn()
    const { host, state, node, click } = mountTree({
      treeData: [
        { key: 'fn', title: (data: any) => `${data.key}:${count.value}` },
        { key: 'dom', title: el('dom'), icon: el('icon') },
        { key: 'component', title: () => createNode(Label, () => ({ text: `label ${count.value}`, onGone: gone })), children: [{ key: 'leaf', title: 'Leaf' }] },
      ],
      switcherIcon: (props: any) => props.isLeaf ? false : el(props.expanded ? 'open' : 'close'),
      draggable: { icon: () => el('grip') },
      checkable: () => el('mark'),
    })
    expect(node('fn:0').querySelector('.vc-tree-switcher')).toBeNull()
    expect(node('dom').querySelector('.vc-tree-icon__customize')!.innerHTML).toContain('<i>icon</i>')
    expect(node('label 0').querySelector('.vc-tree-switcher i')!.textContent).toBe('close')
    expect([...host.querySelectorAll('.vc-tree-draggable-icon i')].map(item => item.textContent)).toEqual(['grip', 'grip', 'grip'])
    expect(host.querySelectorAll('.vc-tree-checkbox i')).toHaveLength(3)

    const label = host.querySelector('.label')
    count.value = 1
    await nextTick()
    expect(node('fn:1')).toBeTruthy()
    expect(node('label 1').querySelector('.label')).toBe(label)

    await click('label 1', 'switcher')
    expect(node('label 1').querySelector('.vc-tree-switcher i')!.textContent).toBe('open')

    state.titleRender = (data: any) => data.key === 'fn' ? null : `r-${data.key}`
    await nextTick()
    expect(node('r-leaf')).toBeTruthy()
    // A function in the data comes first
    expect(node('fn:1')).toBeTruthy()

    state.treeData = []
    await nextTick()
    expect(gone).toHaveBeenCalledTimes(1)
    expect(warn).not.toHaveBeenCalled()
  })

  it('copies a DOM node that all nodes show, and warns', () => {
    const { host } = mountTree({ icon: el('shared', 'u') })
    expect(host.querySelectorAll('.vc-tree-icon__customize u')).toHaveLength(2)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toContain('Pass a function instead')
  })

  it('only takes `treeData`, and warns about child elements', () => {
    const { titles } = mountTree({ treeData: undefined }, { default: () => el('child') })
    expect(titles()).toEqual([])
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toContain('cannot be read as data in Vapor')
  })

  it('runs the motion of expanding with the hooks of the user', async () => {
    const onAfterEnter = vi.fn()
    const { host, titles, click } = mountTree({ motion: { name: 'fold', onAfterEnter } })
    await click('A', 'switcher')
    await nextTick()
    const box = host.querySelector<HTMLElement>('.vc-tree-treenode-motion')!
    expect([...box.querySelectorAll('.vc-tree-title')].map(item => item.textContent)).toEqual(['A0', 'A1'])
    expect(titles()).toEqual(['A', 'A0', 'A1', 'B'])
    await vi.waitFor(() => expect(host.querySelector('.vc-tree-treenode-motion')).toBeNull())
    expect(onAfterEnter).toHaveBeenCalledTimes(1)
    expect(titles()).toEqual(['A', 'A0', 'A1', 'B'])

    await new Promise(resolve => setTimeout(resolve, 5))
    await click('A', 'switcher')
    await vi.waitFor(() => expect(titles()).toEqual(['A', 'B']))
    expect(host.querySelector('.vc-tree-treenode-motion')).toBeNull()
  })

  it('calls the filter again when the tree renders its nodes again', async () => {
    let match = 'a'
    const { host, state } = mountTree({ filterTreeNode: (node: any) => node.key === match })
    const marked = () => [...host.querySelectorAll('.filter-node .vc-tree-title')].map(item => item.textContent)
    expect(marked()).toEqual(['A'])
    match = 'b'
    state.selectedKeys = ['a']
    await nextTick()
    expect(marked()).toEqual(['B'])
  })
})
