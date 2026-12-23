import type { DataNode, TreeProps } from '../src'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, provide, reactive, ref, shallowRef } from 'vue'
import Tree, { UnstableContextKey } from '../src'

function treeData(): DataNode[] {
  return [
    { key: 'a', title: 'A', children: [
      { key: 'a-0', title: 'A0', children: [{ key: 'a-0-0', title: 'A00' }] },
      { key: 'a-1', title: 'A1' },
    ] },
    { key: 'b', title: 'B' },
  ]
}

const wrappers: ReturnType<typeof mount>[] = []

function mountTree(props: TreeProps & Record<string, any> = {}, options?: any) {
  const state = shallowRef<Record<string, any>>({ virtual: false, treeData: treeData(), ...props })
  const wrapper = mount(() => <Tree {...state.value} />, options)
  wrappers.push(wrapper)
  const nodes = () => wrapper.findAll('[role="treeitem"]')
  const node = (title: string) => nodes().find(item => item.find('.vc-tree-title').text() === title)!
  return {
    wrapper,
    nodes,
    node,
    content: (title: string) => node(title).get('.vc-tree-node-content-wrapper'),
    titles: () => wrapper.findAll('.vc-tree-title').map(item => item.text()),
    list: () => wrapper.get('[role="tree"]'),
    setProps: async (next: Record<string, any>) => {
      state.value = { ...state.value, ...next }
      await nextTick()
    },
  }
}

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount())
  vi.useRealTimers()
})

describe('tree structure', () => {
  it('describes the nodes with roles, attributes and classes', async () => {
    const { wrapper, node, nodes, setProps } = mountTree({
      'checkable': true,
      'defaultExpandedKeys': ['a'],
      'defaultCheckedKeys': ['a-0'],
      'defaultSelectedKeys': ['b'],
      'className': 'mine',
      'rootClassName': 'root',
      'rootStyle': { color: 'red' },
      'style': { width: '10px' },
      'showLine': true,
      'data-x': '1',
      'aria-label': 'files',
      'title': 'ignored',
    })
    const root = wrapper.element as HTMLElement
    expect(root.className).toBe('vc-tree mine root vc-tree-show-line')
    expect(root.style.color).toBe('red')
    expect(root.getAttribute('data-x')).toBeNull()

    const list = wrapper.get('[role="tree"]')
    expect(list.classes()).toContain('vc-tree-list')
    expect(list.attributes()).toMatchObject({ 'data-x': '1', 'aria-label': 'files', 'tabindex': '0' })
    expect(list.attributes('title')).toBeUndefined()
    expect((list.element as HTMLElement).style.width).toBe('10px')

    expect(nodes()).toHaveLength(4)
    const attributes = (title: string) => {
      const { id, 'aria-expanded': expanded, 'aria-selected': selected, 'aria-checked': checked, 'aria-disabled': disabled, draggable } = node(title).attributes()
      return { id, expanded, selected, checked, disabled, draggable }
    }
    expect(attributes('A')).toEqual({ id: 'test-id-a', expanded: 'true', selected: 'false', checked: 'mixed', disabled: 'false', draggable: 'false' })
    expect(attributes('A0')).toEqual({ id: 'test-id-a-0', expanded: 'false', selected: 'false', checked: 'true', disabled: 'false', draggable: 'false' })
    expect(attributes('B')).toEqual({ id: 'test-id-b', expanded: undefined, selected: 'true', checked: 'false', disabled: 'false', draggable: 'false' })
    expect(node('A').classes().sort()).toEqual(['vc-tree-treenode', 'vc-tree-treenode-checkbox-indeterminate', 'vc-tree-treenode-switcher-open'])
    expect(node('A1').classes().sort()).toEqual(['vc-tree-treenode', 'vc-tree-treenode-leaf', 'vc-tree-treenode-leaf-last'])
    expect(node('B').classes().sort()).toEqual(['vc-tree-treenode', 'vc-tree-treenode-leaf', 'vc-tree-treenode-leaf-last', 'vc-tree-treenode-selected'])

    const box = node('A').get('.vc-tree-checkbox')
    expect(box.classes()).toEqual(['vc-tree-checkbox', 'vc-tree-checkbox-indeterminate'])
    expect(box.attributes()).toMatchObject({ 'role': 'checkbox', 'aria-checked': 'mixed', 'aria-labelledby': 'test-id-a' })

    expect(Array.from(node('A1').element.children, el => el.classList[0])).toEqual([
      'vc-tree-indent',
      'vc-tree-switcher',
      'vc-tree-checkbox',
      'vc-tree-node-content-wrapper',
    ])
    expect(node('A1').get('.vc-tree-indent').attributes('aria-hidden')).toBe('true')
    expect(node('A1').findAll('.vc-tree-indent-unit').map(el => el.classes())).toEqual([['vc-tree-indent-unit', 'vc-tree-indent-unit-start']])
    expect(node('A1').get('.vc-tree-switcher').classes()).toEqual(['vc-tree-switcher', 'vc-tree-switcher-noop'])
    expect(node('A0').get('.vc-tree-switcher').classes()).toEqual(['vc-tree-switcher', 'vc-tree-switcher_close'])

    const content = node('B').get('.vc-tree-node-content-wrapper')
    expect(content.attributes('title')).toBe('B')
    expect(content.classes()).toEqual(['vc-tree-node-content-wrapper', 'vc-tree-node-content-wrapper-normal', 'vc-tree-node-selected'])
    expect(content.get('.vc-tree-iconEle').classes()).toEqual(['vc-tree-iconEle', 'vc-tree-icon__docu'])
    expect(node('A').get('.vc-tree-iconEle').classes()).toEqual(['vc-tree-iconEle', 'vc-tree-icon__open'])

    await setProps({ showIcon: false, checkable: false, disabled: true, showLine: false, className: undefined, prefixCls: 'my' })
    expect(root.className).toBe('my root')
    expect(wrapper.findAll('.my-iconEle, .my-checkbox')).toHaveLength(0)
    expect(wrapper.findAll('.my-treenode-disabled')).toHaveLength(4)
    expect(wrapper.get('[role="tree"]').attributes('tabindex')).toBeUndefined()
    expect(wrapper.findAll('[aria-selected]')).toHaveLength(0)
  })

  it('measures the indent with a hidden node', () => {
    const { wrapper } = mountTree()
    const measure = wrapper.element.firstElementChild as HTMLElement
    expect(measure.className).toBe('vc-tree-treenode')
    expect(measure.getAttribute('aria-hidden')).toBe('true')
    expect(measure.style.visibility).toBe('hidden')
    expect(measure.querySelector('.vc-tree-indent > .vc-tree-indent-unit')).toBeTruthy()
  })

  it('takes options from the data of a node', async () => {
    const data = [
      { key: 1, title: 'one', disabled: true, className: 'own', style: { color: 'red' }, checkable: false },
      { 'key': 2, 'title': 'two', 'data-x': '1', 'aria-label': 'l', 'disableCheckbox': true, 'isLeaf': false, 'selectable': false, 'value': 'x' },
      { key: 3 },
      { key: 4, title: 0 },
    ]
    const { nodes, wrapper } = mountTree({ treeData: data as any, checkable: true, styles: { item: { margin: '1px' } } })
    const [one, two, three, four] = nodes()
    expect(one!.classes()).toEqual(expect.arrayContaining(['own', 'vc-tree-treenode-disabled']))
    expect((one!.element as HTMLElement).style.color).toBe('red')
    expect((one!.element as HTMLElement).style.margin).toBe('1px')
    expect(one!.find('.vc-tree-checkbox').exists()).toBe(false)
    expect(two!.get('.vc-tree-checkbox').classes()).toContain('vc-tree-checkbox-disabled')
    expect(two!.classes()).toContain('vc-tree-treenode-switcher-close')
    expect(two!.attributes()).not.toHaveProperty('value')
    expect(two!.attributes()).not.toHaveProperty('data-x')
    expect(two!.attributes()).not.toHaveProperty('aria-label')
    expect(three!.get('.vc-tree-title').text()).toBe('---')
    expect(three!.get('.vc-tree-node-content-wrapper').attributes('title')).toBe('---')
    expect(four!.get('.vc-tree-title').text()).toBe('0')
    expect(four!.get('.vc-tree-node-content-wrapper').attributes('title')).toBe('')
    expect(wrapper.findAll('[id]').map(el => el.attributes('id'))).toEqual(['test-id-1', 'test-id-2', 'test-id-3', 'test-id-4'])
  })

  it('reads other fields with fieldNames', async () => {
    const { titles, node } = mountTree({
      treeData: [{ id: 'x', name: 'X', items: [{ id: 'y', name: 'Y' }] }] as any,
      fieldNames: { key: 'id', title: 'name', children: 'items' },
    })
    await node('X').get('.vc-tree-switcher').trigger('click')
    expect(titles()).toEqual(['X', 'Y'])
  })

  it('disables nodes by the unstable context', () => {
    const wrapper = mount({
      setup() {
        provide(UnstableContextKey, { nodeDisabled: node => node.key === 'b' })
        return () => <Tree treeData={treeData()} virtual={false} />
      },
    })
    wrappers.push(wrapper)
    expect(wrapper.findAll('.vc-tree-treenode-disabled')).toHaveLength(1)
  })
})

describe('tree content', () => {
  it('renders titles and `titleRender`', async () => {
    const titleRender = vi.fn((node: any) => node.key === 'b' ? null : <b>{node.title}</b>)
    const data = [...treeData(), { key: 'c', title: (node: any) => <u>{node.key}</u> }, { key: 'd', title: <i>D</i> }]
    const { titles, wrapper, setProps } = mountTree({ treeData: data })
    expect(titles()).toEqual(['A', 'B', 'c', 'D'])
    expect(wrapper.find('.vc-tree-title u').exists()).toBe(true)

    await setProps({ titleRender })
    expect(wrapper.findAll('.vc-tree-title').map(el => el.element.children.length)).toEqual([1, 0, 1, 1])
    // Nothing to show falls back to the title, and a function as the title comes first
    expect(titles()).toEqual(['A', 'B', 'c', 'D'])
    expect(titleRender.mock.calls.map(([node]) => node.key)).not.toContain('c')

    await setProps({ titleRender: undefined })
    expect(wrapper.findAll('.vc-tree-title').map(el => el.element.children.length)).toEqual([0, 0, 1, 1])
  })

  it('gives the props of the node to `icon` and `switcherIcon`', async () => {
    const icon = vi.fn((props: any) => <i>{`${props.eventKey}${props.selected ? '+' : ''}`}</i>)
    const switcherIcon = vi.fn((props: any) => props.eventKey === 'b' ? false : <s>{`${props.expanded}${props.isLeaf}`}</s>)
    const { wrapper, node, setProps } = mountTree({ icon, switcherIcon })
    const icons = () => wrapper.findAll('.vc-tree-icon__customize').map(el => el.text())
    expect(icons()).toEqual(['a', 'b'])
    expect(wrapper.findAll('.vc-tree-switcher').map(el => el.text())).toEqual(['falsefalse'])
    expect(node('B').find('.vc-tree-switcher').exists()).toBe(false)

    await node('B').get('.vc-tree-node-content-wrapper').trigger('click')
    expect(icons()).toEqual(['a', 'b+'])
    await node('A').get('.vc-tree-switcher').trigger('click')
    expect(wrapper.findAll('.vc-tree-switcher').map(el => el.text())).toEqual(['truefalse', 'falsefalse', 'falsetrue'])

    await setProps({
      icon: undefined,
      switcherIcon: undefined,
      treeData: [{ key: 'a', title: 'A', icon: () => <i>own</i>, switcherIcon: () => 'mine' }],
    })
    expect(icons()).toEqual(['own'])
    expect(wrapper.get('.vc-tree-switcher').text()).toBe('mine')
  })

  it('renders a component that `switcherIcon` returns', async () => {
    const Arrow = (props: { open?: boolean }) => <b>{props.open ? 'open' : 'close'}</b>
    Arrow.props = { open: Boolean }
    const { wrapper, node, nodes, setProps } = mountTree({ switcherIcon: (props: any) => <Arrow open={props.expanded} /> })
    const arrows = () => nodes().map(item => item.get('.vc-tree-switcher b').text())
    expect(arrows()).toEqual(['close', 'close'])
    await node('A').get('.vc-tree-switcher').trigger('click')
    expect(arrows()).toEqual(['open', 'close', 'close', 'close'])
    await setProps({ treeData: [{ key: 'b', title: 'B' }] })
    expect(arrows()).toEqual(['close'])
    await setProps({ treeData: [] })
    expect(wrapper.find('b').exists()).toBe(false)
  })

  it('shows content given as vnodes in every node', async () => {
    const { wrapper, node, setProps } = mountTree({
      icon: <i class="icon" />,
      switcherIcon: <i class="switcher" />,
      checkable: <i class="check" />,
      draggable: { icon: <i class="drag" /> },
      defaultExpandAll: true,
    })
    const counts = () => ['.icon', '.switcher', '.check', '.drag'].map(name => wrapper.findAll(name).length)
    expect(counts()).toEqual([5, 5, 5, 5])
    await node('A').get('.vc-tree-switcher').trigger('click')
    expect(counts()).toEqual([2, 2, 2, 2])
    await node('A').get('.vc-tree-switcher').trigger('click')
    expect(counts()).toEqual([5, 5, 5, 5])
    await setProps({ draggable: { icon: false }, icon: null })
    expect(counts()).toEqual([0, 5, 5, 0])
    expect(wrapper.findAll('.vc-tree-draggable-icon')).toHaveLength(0)
  })

  it('shows the vnodes of a node again when it is expanded again', async () => {
    const Label = (props: { text: string }) => <b>{props.text}</b>
    Label.props = ['text']
    const { wrapper, setProps } = mountTree({
      treeData: [{
        key: 'p',
        title: <Label text="P" />,
        children: ['c', 'd'].map(key => ({ key, title: <Label text={key} />, icon: <Label text="icon" />, switcherIcon: <Label text="switcher" /> })),
      }],
      expandedKeys: ['p'],
    })
    const texts = () => wrapper.findAll('b').map(el => el.text())
    const expanded = ['P', 'switcher', 'icon', 'c', 'switcher', 'icon', 'd']
    expect(texts()).toEqual(expanded)
    for (const keys of [[], ['p'], [], ['p']]) {
      await setProps({ expandedKeys: keys })
      await nextTick()
      expect(texts()).toEqual(keys.length ? expanded : ['P'])
    }
  })

  it('marks the nodes that `filterTreeNode` picks', async () => {
    const search = ref('b')
    const { wrapper, titles } = mountTree({ filterTreeNode: (node: any) => node.title.toLowerCase().includes(search.value) })
    expect(wrapper.findAll('.filter-node')).toHaveLength(1)
    search.value = ''
    await nextTick()
    expect(wrapper.findAll('.filter-node')).toHaveLength(2)
    expect(titles()).toEqual(['A', 'B'])
  })

  it('follows other data, and data that is changed in place', async () => {
    const { titles, setProps } = mountTree({ defaultExpandAll: true })
    await setProps({ treeData: [{ key: 'b', title: 'B2' }, { key: 'a', title: 'A2', children: [{ key: 'z', title: 'Z' }] }] })
    expect(titles()).toEqual(['B2', 'A2', 'Z'])

    const data = reactive(treeData())
    await setProps({ treeData: data })
    expect(titles()).toEqual(['A', 'A0', 'A00', 'A1', 'B'])
    data[0]!.title = 'A!'
    data[0]!.children!.push({ key: 'a-2', title: 'A2' })
    await nextTick()
    expect(titles()).toEqual(['A!', 'A0', 'A00', 'A1', 'A2', 'B'])

    await setProps({ treeData: [] })
    expect(titles()).toEqual([])
  })

  it('only renders what is in view with `virtual`', async () => {
    const data = Array.from({ length: 100 }, (_, i) => ({ key: i, title: `n${i}` }))
    const { titles, setProps } = mountTree({ treeData: data, virtual: true, height: 100, itemHeight: 20 })
    expect(titles().length).toBeGreaterThan(4)
    expect(titles().length).toBeLessThan(10)
    await setProps({ virtual: false })
    expect(titles()).toHaveLength(100)
  })
})

describe('tree events', () => {
  it('selects, one or several', async () => {
    const onSelect = vi.fn()
    const { wrapper, content, setProps } = mountTree({ onSelect })
    const selected = () => wrapper.findAll('.vc-tree-node-selected').map(el => el.text())
    await content('A').trigger('click')
    await content('B').trigger('click')
    expect(selected()).toEqual(['B'])
    expect(onSelect.mock.lastCall![1]).toMatchObject({ event: 'select', selected: true, node: { key: 'b', title: 'B', selected: false, pos: '0-1' } })
    expect(onSelect.mock.lastCall![1].selectedNodes.map((node: any) => node.key)).toEqual(['b'])
    expect(onSelect.mock.lastCall![1].nativeEvent.type).toBe('click')
    await content('B').trigger('click')
    expect(onSelect.mock.lastCall![0]).toEqual([])
    expect(selected()).toEqual([])

    await setProps({ multiple: true })
    await content('A').trigger('click')
    await content('B').trigger('click')
    expect(selected()).toEqual(['A', 'B'])

    onSelect.mockClear()
    await setProps({ treeData: [{ key: 'a', title: 'A', disabled: true }, { key: 'b', title: 'B', selectable: false }] })
    await content('A').trigger('click')
    await content('B').trigger('click')
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('checks strictly, and by the title of a node that is not selectable', async () => {
    const onCheck = vi.fn()
    const { node, content, wrapper } = mountTree({ checkable: true, checkStrictly: true, selectable: false, onCheck, defaultExpandAll: true })
    await content('A').trigger('click')
    expect(onCheck.mock.lastCall![0]).toEqual({ checked: ['a'], halfChecked: [] })
    await node('A00').get('.vc-tree-checkbox').trigger('click')
    expect(onCheck.mock.lastCall![0]).toEqual({ checked: ['a', 'a-0-0'], halfChecked: [] })
    expect(onCheck.mock.lastCall![1]).toMatchObject({ event: 'check', checked: true, node: { key: 'a-0-0', checked: false } })
    expect(wrapper.findAll('.vc-tree-checkbox-checked')).toHaveLength(2)
    await node('A').get('.vc-tree-checkbox').trigger('click')
    expect(onCheck.mock.lastCall![0]).toEqual({ checked: ['a-0-0'], halfChecked: [] })
  })

  it('reports the mouse on a node', async () => {
    const log: any[] = []
    const { content, node, setProps, titles } = mountTree({
      onClick: (e: any, item: any) => log.push([e.type, item.key]),
      onDoubleClick: (e: any, item: any) => log.push([e.type, item.key]),
      onMouseEnter: ({ event, node }: any) => log.push([event.type, node.key]),
      onMouseLeave: ({ event, node }: any) => log.push([event.type, node.key]),
      onRightClick: ({ event, node }: any) => log.push([event.type, node.key, event.defaultPrevented]),
      onContextMenu: (event: any) => log.push([event.type]),
    })
    await content('B').trigger('mouseenter')
    await content('B').trigger('click')
    await content('B').trigger('dblclick')
    await content('B').trigger('mouseleave')
    await content('A').trigger('contextmenu')
    expect(log).toEqual([
      ['mouseenter', 'b'],
      ['click', 'b'],
      ['dblclick', 'b'],
      ['mouseleave', 'b'],
      ['contextmenu', 'a', true],
      ['contextmenu'],
    ])

    await setProps({ expandAction: 'click' })
    await content('A').trigger('click')
    expect(titles()).toEqual(['A', 'A0', 'A1', 'B'])
    await content('A').trigger('click', { ctrlKey: true })
    expect(titles()).toHaveLength(4)
    await setProps({ expandAction: 'doubleClick' })
    await content('A').trigger('dblclick')
    expect(titles()).toEqual(['A', 'B'])
    await node('A').get('.vc-tree-switcher').trigger('click')
    expect(titles()).toHaveLength(4)
  })

  it('moves the active node with the keyboard', async () => {
    const onActiveChange = vi.fn()
    const onExpand = vi.fn()
    const onSelect = vi.fn()
    const onKeyDown = vi.fn()
    const { wrapper, list, node, setProps, titles } = mountTree({ onActiveChange, onExpand, onSelect, onKeyDown })
    const active = () => wrapper.findAll('.vc-tree-treenode-active').map(el => el.get('.vc-tree-title').text())
    const press = (keyCode: number) => list().trigger('keydown', { keyCode })
    await list().trigger('focus')
    expect(active()).toEqual(['A'])
    expect(list().attributes('aria-activedescendant')).toBe('test-id-a')

    await press(39) // right: expand, then go in
    expect(titles()).toHaveLength(4)
    expect(onExpand.mock.lastCall![0]).toEqual(['a'])
    await vi.waitFor(async () => {
      await press(39)
      expect(active()).toEqual(['A0'])
    })
    await press(40)
    expect(active()).toEqual(['A1'])
    await press(37) // left: to the parent, then collapse
    expect(active()).toEqual(['A'])
    await press(37)
    expect(titles()).toEqual(['A', 'B'])
    await press(38)
    expect(active()).toEqual(['B'])
    await press(36)
    expect(active()).toEqual(['A'])
    await press(35)
    expect(active()).toEqual(['B'])
    await press(13)
    expect(onSelect.mock.lastCall![0]).toEqual(['b'])
    expect(onKeyDown).toHaveBeenCalled()

    await node('B').trigger('mousemove')
    expect(active()).toEqual([])
    expect(onActiveChange.mock.lastCall).toEqual([null])

    await list().trigger('blur')
    await list().trigger('focus')
    expect(active()).toEqual(['B'])

    await setProps({ checkable: true })
    await press(32)
    expect(wrapper.findAll('.vc-tree-checkbox-checked')).toHaveLength(1)

    onActiveChange.mockClear()
    await setProps({ disabled: true })
    await press(40)
    expect(onActiveChange).not.toHaveBeenCalled()
  })
})

describe('tree loadData', () => {
  it('loads a node that is expanded, once', async () => {
    let done!: () => void
    const loadData = vi.fn(() => new Promise<void>((resolve) => {
      done = resolve
    }))
    const onLoad = vi.fn()
    const data = [{ key: 'p', title: 'P' }, { key: 'q', title: 'Q', isLeaf: true }]
    const { node, wrapper, setProps, titles } = mountTree({ treeData: data, loadData, onLoad })
    expect(loadData).not.toHaveBeenCalled()
    expect(node('P').classes()).toContain('vc-tree-treenode-switcher-close')
    expect(node('Q').classes()).toContain('vc-tree-treenode-leaf')

    await node('P').get('.vc-tree-switcher').trigger('click')
    expect(loadData).toHaveBeenCalledTimes(1)
    expect((loadData.mock.calls as any)[0][0]).toMatchObject({ key: 'p', title: 'P' })
    expect(node('P').classes()).toContain('vc-tree-treenode-loading')
    expect(wrapper.findAll('.vc-tree-icon_loading')).toHaveLength(1)
    // The switcher does nothing in the meantime
    await node('P').get('.vc-tree-switcher').trigger('click')
    expect(node('P').classes()).toContain('vc-tree-treenode-switcher-open')

    await setProps({ treeData: [{ ...data[0], children: [{ key: 'c', title: 'C', isLeaf: true }] }, data[1]] })
    done()
    await vi.waitFor(() => expect(onLoad).toHaveBeenCalledTimes(1))
    await nextTick()
    expect(onLoad.mock.calls[0]).toMatchObject([['p'], { event: 'load', node: { key: 'p' } }])
    expect(titles()).toEqual(['P', 'C', 'Q'])
    expect(wrapper.findAll('.vc-tree-treenode-loading')).toHaveLength(0)
    expect(loadData).toHaveBeenCalledTimes(1)
  })

  it('keeps every node loaded when several are done together', async () => {
    let done!: () => void
    const pending = new Promise<void>((resolve) => {
      done = resolve
    })
    const loadData = vi.fn(() => pending)
    const onLoad = vi.fn()
    const { wrapper } = mountTree({
      treeData: [{ key: 'p', title: 'P' }, { key: 'q', title: 'Q' }],
      defaultExpandedKeys: ['p', 'q'],
      loadData,
      onLoad,
    })
    expect(loadData).toHaveBeenCalledTimes(2)
    done()
    await vi.waitFor(() => expect(wrapper.findAll('.vc-tree-treenode-loading')).toHaveLength(0))
    expect(onLoad.mock.calls.map(([keys]) => keys)).toEqual([['p'], ['p', 'q']])
    expect(loadData).toHaveBeenCalledTimes(2)
  })

  it('loads nodes that are expanded from the start, and collapses one that failed', async () => {
    const loadData = vi.fn((node: any) => node.key === 'p' ? Promise.resolve() : Promise.reject(new Error('no')))
    const { node, wrapper } = mountTree({
      treeData: [{ key: 'p', title: 'P' }, { key: 'q', title: 'Q' }],
      loadData,
      defaultExpandedKeys: ['p'],
      showIcon: false,
    })
    expect(loadData).toHaveBeenCalledTimes(1)
    await nextTick()
    await vi.waitFor(() => expect(wrapper.findAll('.vc-tree-treenode-loading')).toHaveLength(0))
    // Loaded without children: a leaf
    expect(node('P').classes()).toContain('vc-tree-treenode-leaf')

    await node('Q').get('.vc-tree-switcher').trigger('click')
    await vi.waitFor(() => expect(node('Q').classes()).toContain('vc-tree-treenode-switcher-close'))
  })
})

describe('tree drag and drop', () => {
  /** jsdom has no layout: every node is 20px high */
  function fire(el: Element, type: string, clientY = 0, clientX = 0) {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY })
    el.getBoundingClientRect = () => ({ top: 0, height: 20 }) as any
    el.dispatchEvent(event)
    return nextTick()
  }

  /** The width of one level, which the tree measures when a node is dragged */
  function setIndent(wrapper: ReturnType<typeof mount>) {
    Object.defineProperty(wrapper.get('[aria-hidden] .vc-tree-indent-unit').element, 'offsetWidth', { value: 24 })
  }

  it('drops a node behind or into another one', async () => {
    const log: string[] = []
    const onDrop = vi.fn()
    const on = (name: string) => (info: any) => log.push(`${name}:${info.node.key}`)
    const { wrapper, content, node } = mountTree({
      draggable: true,
      defaultExpandedKeys: ['a'],
      onDrop,
      onDragStart: on('start'),
      onDragEnter: on('enter'),
      onDragOver: on('over'),
      onDragLeave: on('leave'),
      onDragEnd: on('end'),
    })
    setIndent(wrapper)
    expect(node('A').attributes('draggable')).toBe('true')
    expect(node('A').classes()).toContain('vc-tree-treenode-draggable')

    await fire(content('B').element, 'dragstart')
    expect(node('B').classes()).toContain('dragging')
    expect(content('B').classes()).toContain('vc-tree-node-selected')
    await fire(content('A1').element, 'dragenter', 15)
    await fire(content('A1').element, 'dragover', 15)
    expect(node('A1').classes()).toEqual(expect.arrayContaining(['drop-target', 'drag-over-gap-bottom']))
    expect(node('A').classes()).toContain('drop-container')
    const indicator = content('A1').element.lastElementChild as HTMLElement
    expect(indicator.style.position).toBe('absolute')
    expect(indicator.style.bottom).toBe('0px')
    expect(wrapper.findAll('.drop-target')).toHaveLength(1)

    await fire(content('A1').element, 'drop', 15)
    expect(onDrop).toHaveBeenCalledTimes(1)
    expect(onDrop.mock.calls[0]![0]).toMatchObject({
      node: { key: 'a-1' },
      dragNode: { key: 'b' },
      dragNodesKeys: ['b'],
      dropToGap: true,
      dropPosition: 2,
    })
    expect(wrapper.findAll('.drop-target, .dragging, .drop-container')).toHaveLength(0)
    await fire(content('B').element, 'dragend')
    expect(content('B').classes()).not.toContain('vc-tree-node-selected')
    expect(log).toEqual(['start:b', 'enter:a-1', 'over:a-1', 'end:b'])
  })

  it('renders `dropIndicatorRender`, and resets when the pointer leaves', async () => {
    const dropIndicatorRender = vi.fn(({ dropPosition, prefixCls, direction }: any) => <em>{`${dropPosition}${prefixCls}${direction}`}</em>)
    const allowDrop = vi.fn(({ dropNode }: any) => dropNode.key !== 'b')
    const { wrapper, content } = mountTree({ draggable: { nodeDraggable: (node: any) => node.key !== 'a' }, dropIndicatorRender, allowDrop, direction: 'rtl', defaultExpandAll: true })
    setIndent(wrapper)
    expect(wrapper.findAll('[draggable="true"]')).toHaveLength(4)
    await fire(content('A1').element, 'dragstart')
    await fire(content('A00').element, 'dragenter', 15)
    expect(content('A00').get('em').text()).toBe('1vc-treertl')
    await fire(content('B').element, 'dragenter', 15)
    expect(allowDrop).toHaveBeenCalled()
    expect(wrapper.find('em').exists()).toBe(false)

    await fire(content('A00').element, 'dragenter', 15)
    expect(wrapper.find('em').exists()).toBe(true)
    await fire(content('A00').element, 'dragleave', 15)
    expect(wrapper.find('em').exists()).toBe(false)
    window.dispatchEvent(new Event('dragend'))
    await nextTick()
    expect(wrapper.findAll('.dragging')).toHaveLength(0)
  })

  it('does not drag a disabled node, but collapses the one that is dragged', async () => {
    const onDragStart = vi.fn()
    const data = treeData()
    data[1]!.disabled = true
    const { titles, node, content } = mountTree({ draggable: true, treeData: data, defaultExpandAll: true, onDragStart })
    expect(node('B').attributes('draggable')).toBe('false')
    await fire(content('B').element, 'dragstart')
    expect(onDragStart).not.toHaveBeenCalled()
    await fire(content('A0').element, 'dragstart')
    expect(titles()).toEqual(['A', 'A0', 'A1', 'B'])
    window.dispatchEvent(new Event('dragend'))
  })
})

describe('tree motion', () => {
  const global = { stubs: { transition: false } }

  it('shows the nodes in a wrapper while it lasts', async () => {
    const log: string[] = []
    const { wrapper, node, titles } = mountTree({
      motion: {
        name: 'fold',
        onBeforeEnter: () => log.push('before-enter'),
        onAfterEnter: () => log.push('after-enter'),
        onBeforeLeave: () => log.push('before-leave'),
        onAfterLeave: () => log.push('after-leave'),
      },
      defaultExpandedKeys: ['a-0'],
      defaultExpandParent: false,
    }, { attachTo: document.body, global })
    const motion = () => wrapper.find('.vc-tree-treenode-motion')
    expect(motion().exists()).toBe(false)

    await node('A').get('.vc-tree-switcher').trigger('click')
    await nextTick()
    expect(motion().classes()).toContain('fold-enter')
    expect(motion().findAll('[role="treeitem"]').map(el => el.get('.vc-tree-title').text())).toEqual(['A0', 'A00', 'A1'])
    expect(titles()).toEqual(['A', 'A0', 'A00', 'A1', 'B'])
    // Another node cannot be toggled in the meantime
    await node('A').get('.vc-tree-switcher').trigger('click')
    expect(node('A').classes()).toContain('vc-tree-treenode-switcher-open')

    await vi.waitFor(() => expect(motion().exists()).toBe(false))
    expect(titles()).toEqual(['A', 'A0', 'A00', 'A1', 'B'])

    await new Promise(resolve => setTimeout(resolve, 5))
    await node('A').get('.vc-tree-switcher').trigger('click')
    await nextTick()
    expect(motion().exists()).toBe(true)
    await vi.waitFor(() => expect(motion().classes()).toContain('fold-leave'), { interval: 1 })
    await vi.waitFor(() => expect(motion().exists()).toBe(false))
    expect(titles()).toEqual(['A', 'B'])
    expect(log).toEqual(['before-enter', 'after-enter', 'before-leave', 'after-leave'])
  })

  it('is over at once for a node that is out of view', async () => {
    const treeData = Array.from({ length: 50 }, (_, i) => ({ key: `${i}`, title: `n${i}`, children: [{ key: `${i}-0`, title: `c${i}` }] }))
    const { wrapper, titles, setProps } = mountTree({ treeData, motion: { name: 'fold' }, virtual: true, height: 100, itemHeight: 20, expandedKeys: [] }, { attachTo: document.body, global })
    await setProps({ expandedKeys: ['30'] })
    await nextTick()
    expect(wrapper.find('.vc-tree-treenode-motion').exists()).toBe(false)
    const holder = wrapper.get('.vc-tree-list-holder')
    holder.element.scrollTop = 600
    await holder.trigger('scroll')
    expect(titles()).toEqual(expect.arrayContaining(['n30', 'c30', 'n31']))
    expect(wrapper.find('.vc-tree-treenode-motion').exists()).toBe(false)
  })
})
