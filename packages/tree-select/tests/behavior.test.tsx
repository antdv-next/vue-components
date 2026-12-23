import { afterEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { SHOW_ALL, SHOW_CHILD, SHOW_PARENT } from '../src'
import { clickNode, createTreeData, flush, mountSelect, prefix, press, query, queryAll, tags, texts, titles, treeNode, type } from './util'

const activeNode = () => query(`.${prefix}-tree-treenode-active`)?.querySelector(`.${prefix}-tree-title`)?.textContent
const root = () => query(`.${prefix}`)

afterEach(() => {
  document.body.innerHTML = ''
})

describe('treeSelect single', () => {
  it('opens, selects with the mouse and closes', async () => {
    const onChange = vi.fn()
    const onSelect = vi.fn()
    const onPopupVisibleChange = vi.fn()
    const wrapper = await mountSelect({ placeholder: 'pick', treeDefaultExpandAll: true, onChange, onSelect, onPopupVisibleChange })
    expect(query(`.${prefix}-placeholder`).textContent).toBe('pick')

    root().dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
    await flush()
    expect(root().className).toContain(`${prefix}-open`)
    expect(titles()).toEqual(['A', 'A1', 'A11', 'A12', 'A2', 'B'])

    await clickNode('A2')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0].slice(0, 2)).toEqual(['a2', ['A2']])
    expect(onChange.mock.calls[0][2]).toMatchObject({ triggerValue: 'a2', selected: true, preValue: [] })
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('a2', { title: 'A2', value: 'a2' })
    expect(query(`.${prefix}-content`).textContent).toBe('A2')
    expect(root().className).not.toContain(`${prefix}-open`)
    expect(onPopupVisibleChange.mock.calls).toEqual([[true], [false]])
    wrapper.unmount()
  })

  it('follows `value`, and shows nothing for an empty one', async () => {
    const wrapper = await mountSelect({ value: 'a1', open: true, treeDefaultExpandAll: true })
    const content = () => query(`.${prefix}-content`).textContent
    const selected = () => texts(`.${prefix}-tree-treenode-selected .${prefix}-tree-title`)
    expect(content()).toBe('A1')
    expect(selected()).toEqual(['A1'])
    await wrapper.setProps({ value: 'b' })
    expect(content()).toBe('B')
    expect(selected()).toEqual(['B'])
    await wrapper.setProps({ value: null })
    expect(content()).toBe('')
    expect(selected()).toEqual([])
    await wrapper.setProps({ value: { value: 'a2', label: 'Mine' }, labelInValue: true })
    expect(content()).toBe('Mine')
    wrapper.unmount()
  })

  it('works with the keyboard', async () => {
    const onChange = vi.fn()
    const onTreeExpand = vi.fn()
    const wrapper = await mountSelect({ onChange, onTreeExpand })
    await press('Enter')
    expect(root().className).toContain(`${prefix}-open`)
    expect(activeNode()).toBe('A')

    await press('ArrowRight')
    expect(onTreeExpand).toHaveBeenLastCalledWith(['a'])
    expect(titles()).toEqual(['A', 'A1', 'A2', 'B'])
    await new Promise(resolve => setTimeout(resolve, 20))
    await press('ArrowDown')
    await press('ArrowDown')
    expect(activeNode()).toBe('A2')
    expect(query('[aria-live="assertive"]').textContent).toBe('a2')
    await press('ArrowLeft')
    expect(activeNode()).toBe('A')
    await press('ArrowUp')
    expect(activeNode()).toBe('B')

    await press('Enter')
    expect(onChange.mock.calls[0][0]).toBe('b')
    expect(root().className).not.toContain(`${prefix}-open`)

    await press('Enter')
    expect(root().className).toContain(`${prefix}-open`)
    expect(activeNode()).toBe('B')
    await press('Escape')
    expect(root().className).not.toContain(`${prefix}-open`)
    wrapper.unmount()
  })

  it('starts with the first node that can be selected, and does not select another one', async () => {
    const onChange = vi.fn()
    const wrapper = await mountSelect({
      onChange,
      open: true,
      treeData: [{ title: 'Off', value: 'off', disabled: true }, { title: 'Fixed', value: 'fixed', selectable: false }, { title: 'On', value: 'on' }],
    })
    expect(activeNode()).toBe('On')
    await press('ArrowUp')
    expect(activeNode()).toBe('Fixed')
    await press('Enter')
    await clickNode('Off')
    await clickNode('Fixed')
    expect(onChange).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('expands the node that is clicked with `treeExpandAction`', async () => {
    const wrapper = await mountSelect({ open: true, treeExpandAction: 'click' })
    await clickNode('A')
    expect(titles()).toEqual(['A', 'A1', 'A2', 'B'])
    wrapper.unmount()
  })
})

describe('treeSelect multiple', () => {
  it('adds and removes values', async () => {
    const onChange = vi.fn()
    const onSelect = vi.fn()
    const onDeselect = vi.fn()
    const wrapper = await mountSelect({ multiple: true, open: true, onChange, onSelect, onDeselect, allowClear: true })
    await clickNode('A')
    await clickNode('B')
    expect(tags()).toEqual(['A', 'B'])
    expect(onChange.mock.lastCall!.slice(0, 2)).toEqual([['a', 'b'], ['A', 'B']])
    await clickNode('A')
    expect(tags()).toEqual(['B'])
    expect(onDeselect).toHaveBeenLastCalledWith('a', expect.objectContaining({ value: 'a' }))
    expect(onChange.mock.lastCall![2]).toMatchObject({ triggerValue: 'a', selected: false })

    queryAll(`.${prefix}-selection-item-remove`)[0].click()
    await flush()
    expect(tags()).toEqual([])
    expect(onDeselect).toHaveBeenLastCalledWith('b', expect.objectContaining({ value: 'b' }))
    expect(onSelect.mock.calls.map(([value]) => value)).toEqual(['a', 'b'])

    await clickNode('A')
    query(`.${prefix}-clear`).click()
    await flush()
    expect(onChange.mock.lastCall!.slice(0, 2)).toEqual([[], []])
    expect(tags()).toEqual([])
    wrapper.unmount()
  })

  it.each([
    [SHOW_ALL, ['a1', 'a11', 'a12'], ['a', 'a1', 'a11', 'a12', 'a2']],
    [SHOW_PARENT, ['a1'], ['a']],
    [SHOW_CHILD, ['a11', 'a12'], ['a11', 'a12', 'a2']],
    [undefined, ['a11', 'a12'], ['a11', 'a12', 'a2']],
  ])('gives the values of %s', async (showCheckedStrategy, first, second) => {
    const onChange = vi.fn()
    const wrapper = await mountSelect({ treeCheckable: true, showCheckedStrategy, open: true, treeDefaultExpandAll: true, onChange })
    const checked = () => texts(`.${prefix}-tree-treenode-checkbox-checked .${prefix}-tree-title`)
    await clickNode('A1', 'checkbox')
    expect([...onChange.mock.lastCall![0]].sort()).toEqual(first)
    expect(onChange.mock.lastCall![2]).toMatchObject({ triggerValue: 'a1', checked: true })
    expect(checked()).toEqual(['A1', 'A11', 'A12'])
    expect(texts(`.${prefix}-tree-treenode-checkbox-indeterminate .${prefix}-tree-title`)).toEqual(['A'])
    expect([...tags()].sort()).toEqual(first.map(value => value.toUpperCase()))

    await clickNode('A2')
    expect([...onChange.mock.lastCall![0]].sort()).toEqual(second)
    expect(checked()).toEqual(['A', 'A1', 'A11', 'A12', 'A2'])

    await clickNode('A')
    expect(onChange.mock.lastCall![0]).toEqual([])
    expect(checked()).toEqual([])
    wrapper.unmount()
  })

  it('does not conduct with `treeCheckStrictly`', async () => {
    const onChange = vi.fn()
    const wrapper = await mountSelect({ treeCheckable: true, treeCheckStrictly: true, open: true, treeDefaultExpandAll: true, onChange })
    await clickNode('A')
    await clickNode('A11')
    expect(onChange.mock.lastCall!.slice(0, 2)).toEqual([
      [expect.objectContaining({ value: 'a', label: 'A' }), expect.objectContaining({ value: 'a11', label: 'A11' })],
      null,
    ])
    expect(texts(`.${prefix}-tree-treenode-checkbox-checked .${prefix}-tree-title`)).toEqual(['A', 'A11'])
    wrapper.unmount()
  })

  it('keeps values that are not in the tree when others are checked', async () => {
    const onChange = vi.fn()
    const wrapper = await mountSelect({ treeCheckable: true, open: true, defaultValue: ['gone'], onChange })
    await clickNode('B')
    expect(onChange.mock.lastCall![0]).toEqual(['gone', 'b'])
    expect(tags()).toEqual(['gone', 'B'])
    wrapper.unmount()
  })

  it('stops at `maxCount`', async () => {
    const onChange = vi.fn()
    const wrapper = await mountSelect({
      treeCheckable: true,
      maxCount: 2,
      open: true,
      treeDefaultExpandAll: true,
      onChange,
      treeData: [
        { title: 'P', value: 'p', children: ['p1', 'p2', 'p3'].map(value => ({ title: value, value })) },
        { title: 'Q', value: 'q' },
      ],
    })
    const disabled = () => texts(`.${prefix}-tree-treenode-disabled .${prefix}-tree-title`)
    expect(disabled()).toEqual(['P'])
    await clickNode('p1')
    await clickNode('Q')
    expect(onChange.mock.lastCall![0]).toEqual(['p1', 'q'])
    expect(disabled()).toEqual(['P', 'p2', 'p3'])
    await clickNode('p2')
    expect(onChange).toHaveBeenCalledTimes(2)
    await clickNode('Q')
    expect(onChange.mock.lastCall![0]).toEqual(['p1'])
    expect(disabled()).not.toContain('p2')
    wrapper.unmount()
  })
})

describe('treeSelect data', () => {
  it('builds the tree of `treeDataSimpleMode`', async () => {
    const list = [
      { id: 1, pId: 0, title: 'one', value: '1' },
      { id: 2, pId: 1, title: 'two', value: '2' },
      { id: 3, pId: 9, title: 'orphan', value: '3' },
    ]
    const wrapper = await mountSelect({ treeData: list, treeDataSimpleMode: true, treeDefaultExpandAll: true, open: true })
    expect(titles()).toEqual(['one', 'two', 'orphan'])
    await wrapper.setProps({
      treeDataSimpleMode: { id: 'key', pId: 'parent', rootPId: 'root' },
      treeData: [
        { key: 'x', parent: 'root', title: 'X', value: 'x' },
        { key: 'y', parent: 'x', title: 'Y', value: 'y' },
        { key: 'z', parent: 'none', title: 'Z', value: 'z' },
      ],
      treeExpandedKeys: ['x'],
    })
    await flush()
    expect(titles()).toEqual(['X', 'Y'])
    wrapper.unmount()
  })

  it('reads `fieldNames`', async () => {
    const onChange = vi.fn()
    const wrapper = await mountSelect({
      fieldNames: { label: 'name', value: 'id', children: 'items' },
      treeData: [{ name: 'Parent', id: 'p', items: [{ name: 'Child', id: 'c' }] }],
      treeDefaultExpandAll: true,
      treeCheckable: true,
      showCheckedStrategy: SHOW_PARENT,
      open: true,
      onChange,
    })
    expect(titles()).toEqual(['Parent', 'Child'])
    await clickNode('Child')
    expect(onChange.mock.lastCall!.slice(0, 2)).toEqual([['p'], ['Parent']])
    expect(tags()).toEqual(['Parent'])
    wrapper.unmount()
  })

  it('shows `treeNodeLabelProp` in the selector', async () => {
    const wrapper = await mountSelect({ treeNodeLabelProp: 'short', open: true, value: 'x', treeData: [{ title: 'Long title', short: 'S', value: 'x' }] })
    expect(titles()).toEqual(['Long title'])
    expect(query(`.${prefix}-content`).textContent).toBe('S')
    wrapper.unmount()
  })

  it('loads the children of a node that is expanded', async () => {
    const onTreeLoad = vi.fn()
    const data = reactive<any[]>([{ title: 'P', value: 'p' }, { title: 'Leaf', value: 'l', isLeaf: true }])
    const loadData = vi.fn(async (node: any) => {
      data[0].children = [{ title: `${node.title}1`, value: 'p1', isLeaf: true }]
    })
    const wrapper = await mountSelect({ treeData: data, loadData, onTreeLoad, open: true, showSearch: true })
    expect(loadData).not.toHaveBeenCalled()
    await clickNode('P', 'switcher')
    await flush()
    expect(loadData).toHaveBeenCalledTimes(1)
    expect(loadData.mock.calls[0][0]).toMatchObject({ value: 'p', key: 'p' })
    expect(onTreeLoad.mock.calls[0][0]).toEqual(['p'])
    expect(titles()).toEqual(['P', 'P1', 'Leaf'])
    wrapper.unmount()
  })

  it('does not load while searching', async () => {
    const loadData = vi.fn(() => Promise.resolve())
    const wrapper = await mountSelect({ treeData: [{ title: 'P', value: 'p' }], loadData, open: true, showSearch: true, treeExpandedKeys: ['p'], searchValue: 'p' })
    expect(loadData).not.toHaveBeenCalled()
    await wrapper.setProps({ searchValue: '' })
    await flush()
    expect(loadData).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('leaves the expanded keys to `treeExpandedKeys`', async () => {
    const onTreeExpand = vi.fn()
    const wrapper = await mountSelect({ treeExpandedKeys: ['a'], onTreeExpand, open: true })
    expect(titles()).toEqual(['A', 'A1', 'A2', 'B'])
    await clickNode('A1', 'switcher')
    expect(onTreeExpand).toHaveBeenLastCalledWith(['a', 'a1'])
    expect(titles()).toEqual(['A', 'A1', 'A2', 'B'])
    await wrapper.setProps({ treeExpandedKeys: ['a', 'a1'] })
    expect(titles()).toEqual(['A', 'A1', 'A11', 'A12', 'A2', 'B'])
    wrapper.unmount()
  })

  it('tells when the list scrolls', async () => {
    const onPopupScroll = vi.fn()
    const wrapper = await mountSelect({ virtual: undefined, listHeight: 40, treeDefaultExpandAll: true, onPopupScroll, open: true })
    query(`.${prefix}-tree-list-holder`).dispatchEvent(new Event('scroll'))
    expect(onPopupScroll).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('opens the parents of `treeExpandedKeys` until the next update', async () => {
    const onTreeExpand = vi.fn()
    const wrapper = await mountSelect({ treeExpandedKeys: ['a1', 'gone'], onTreeExpand, open: true, multiple: true })
    expect(titles()).toEqual(['A', 'A1', 'A11', 'A12', 'A2', 'B'])
    await clickNode('B')
    await flush()
    expect(titles()).toEqual(['A', 'B'])
    await clickNode('A', 'switcher')
    expect(onTreeExpand).toHaveBeenLastCalledWith(['a1', 'gone', 'a'])
    wrapper.unmount()
  })

  it('shows `notFoundContent` without data, and the tree once there is some', async () => {
    const wrapper = await mountSelect({ treeData: [], notFoundContent: 'nothing', open: true })
    const empty = () => query(`.${prefix}-empty`)
    expect(empty().textContent).toBe('nothing')
    expect(empty().getAttribute('role')).toBe('listbox')
    const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    empty().dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)

    await wrapper.setProps({ treeData: [{ title: 'New', value: 'new' }] })
    await flush()
    expect(empty()).toBe(null)
    expect(titles()).toEqual(['New'])
    await wrapper.setProps({ treeData: [] })
    await flush()
    expect(empty().textContent).toBe('nothing')
    wrapper.unmount()
  })

  it('passes the size of the list on, and only renders what is visible', async () => {
    const treeData = Array.from({ length: 100 }, (_, value) => ({ title: `n${value}`, value }))
    const wrapper = await mountSelect({ treeData, virtual: undefined, listHeight: 60, listItemHeight: 20, open: true })
    const holder = () => query(`.${prefix}-tree-list-holder`)
    expect(titles().length).toBeLessThan(10)
    expect(holder().style.maxHeight || holder().style.height).toBe('60px')
    await wrapper.setProps({ popupMatchSelectWidth: false })
    await flush()
    expect(titles()).toHaveLength(100)
    wrapper.unmount()
  })
})

describe('treeSelect search', () => {
  it('filters by the value, expands what is left and starts over once selected', async () => {
    const onSearch = vi.fn()
    const wrapper = await mountSelect({ showSearch: true, onSearch, treeDefaultExpandedKeys: ['a'] })
    await type('A1')
    expect(onSearch).toHaveBeenLastCalledWith('A1')
    expect(titles()).toEqual(['A', 'A1', 'A11', 'A12'])
    expect(texts(`.${prefix}-tree .filter-node .${prefix}-tree-title`)).toEqual(['A1', 'A11', 'A12'])
    expect(activeNode()).toBe('A1')
    await press('Enter')
    expect(query(`.${prefix}-content`).textContent).toBe('A1')
    expect(query<HTMLInputElement>('input').value).toBe('')
    await press('Enter')
    await flush()
    expect(titles()).toEqual(['A', 'A1', 'A2', 'B'])
    wrapper.unmount()
  })

  it('takes the options from `showSearch`, which win over the deprecated props', async () => {
    const onSearch = vi.fn()
    const deprecated = vi.fn()
    const filterTreeNode = vi.fn((input: string, node: any) => node.title === input)
    const wrapper = await mountSelect({
      multiple: true,
      open: true,
      treeDefaultExpandAll: true,
      showSearch: { onSearch, filterTreeNode, autoClearSearchValue: false },
      onSearch: deprecated,
    })
    await type('A2')
    expect(deprecated).not.toHaveBeenCalled()
    expect(onSearch).toHaveBeenCalledWith('A2')
    expect(titles()).toEqual(['A', 'A2'])
    await clickNode('A2')
    expect(query<HTMLInputElement>('input').value).toBe('A2')

    await wrapper.setProps({ showSearch: { filterTreeNode: false } })
    expect(titles()).toEqual(['A', 'A1', 'A2', 'B'])
    await wrapper.setProps({ showSearch: { treeNodeFilterProp: 'title', searchValue: 'b' } })
    expect(titles()).toEqual(['B'])
    wrapper.unmount()
  })

  it('keeps `searchValue` until its owner changes it', async () => {
    const wrapper = await mountSelect({ showSearch: true, searchValue: 'b', open: true, multiple: true })
    await clickNode('B')
    expect(titles()).toEqual(['B'])
    await wrapper.setProps({ searchValue: 'a2' })
    expect(titles()).toEqual(['A', 'A2'])
    // Falls back to an empty one
    await wrapper.setProps({ searchValue: undefined })
    await flush()
    expect(titles()).toContain('B')
    expect(titles()).toContain('A')
    await wrapper.setProps({ inputValue: 'b' })
    expect(titles()).toEqual(['B'])
    wrapper.unmount()
  })
})

describe('treeSelect updates', () => {
  it('follows data that is changed in place', async () => {
    const treeData = reactive(createTreeData())
    const wrapper = await mountSelect({ treeData, value: ['a'], multiple: true, open: true })
    treeData[0].title = 'New A'
    treeData.push({ title: 'C', value: 'c' })
    await flush()
    expect(titles()).toEqual(['New A', 'B', 'C'])
    expect(tags()).toEqual(['New A'])
    treeData[0].disabled = true
    await flush()
    expect(treeNode('New A').className).toContain('treenode-disabled')
    expect(queryAll(`.${prefix}-selection-item-remove`)).toHaveLength(0)
    wrapper.unmount()
  })

  it('focuses, blurs and scrolls', async () => {
    const wrapper = await mountSelect({ open: true })
    ;(wrapper.vm as any).focus()
    expect(document.activeElement).toBe(query('input'))
    ;(wrapper.vm as any).blur()
    expect(document.activeElement).toBe(document.body)
    expect(() => (wrapper.vm as any).scrollTo({ key: 'b' })).not.toThrow()
    wrapper.unmount()
  })
})
