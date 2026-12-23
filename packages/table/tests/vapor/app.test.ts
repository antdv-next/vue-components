import type { ExpandIconProps } from '../../src'
import createNode from '@v-c/util/dist/createNode'
import { resetWarned } from '@v-c/util/dist/warning'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { markRaw, nextTick, reactive, ref, shallowReactive } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Table, { Column, Summary, VirtualTable } from '../../src'
import Counter from './Counter.vue'
import Hidden from './Hidden.vue'
import Row from './Row.vue'
import Totals from './Totals.vue'

function createColumns(): any[] {
  return [
    { title: 'Name', dataIndex: 'name', key: 'name', width: 100 },
    { title: 'Age', dataIndex: 'age', key: 'age', width: 80 },
    { title: 'City', dataIndex: 'city', key: 'city' },
  ]
}

function createData(): any[] {
  return [
    { key: 'a', name: 'A', age: 1, city: 'X' },
    { key: 'b', name: 'B', age: 2, city: 'Y' },
    { key: 'c', name: 'C', age: 3, city: 'Z' },
  ]
}

function el(tag: string, text = '', className = '') {
  return Object.assign(document.createElement(tag), { textContent: text, className })
}

function mountTable(props: Record<string, any> = {}, Component: any = Table, slots?: any) {
  const res = mountVapor(Component, { columns: createColumns(), data: createData(), ...props }, slots)
  const all = (selector: string) => [...res.host.querySelectorAll<HTMLElement>(selector)]
  return {
    ...res,
    all,
    texts: (rows: string) => all(rows).map(row => [...row.children].map(cell => cell.textContent!.trim())),
    row: (key: string) => res.host.querySelector<HTMLElement>(`[data-row-key="${key}"]`)!,
    click: async (selector: string, index = 0) => {
      all(selector)[index]!.click()
      await nextTick()
    },
  }
}

describe('table in a plain Vapor app', () => {
  let error: any
  beforeEach(() => {
    resetWarned()
    error = vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders `columns` and `data`, and follows its props', async () => {
    const { host, state, texts, row, all } = mountTable({ 'expandable': {}, 'className': 'mine', 'data-x': '1', 'aria-label': 'people', 'title': () => 'Title', 'footer': (data: any[]) => el('i', String(data.length)) })
    const root = host.firstElementChild!
    expect(root.className).toBe('vc-table mine')
    expect(root.getAttribute('data-x')).toBe('1')
    expect(host.querySelector('table')!.getAttribute('aria-label')).toBe('people')
    expect(texts('thead tr')).toEqual([['Name', 'Age', 'City']])
    expect(texts('tbody tr')).toEqual([['A', '1', 'X'], ['B', '2', 'Y'], ['C', '3', 'Z']])
    expect(host.querySelector('.vc-table-title')!.textContent).toBe('Title')
    expect(host.querySelector('.vc-table-footer i')!.textContent).toBe('3')

    const rows = all('tbody tr')
    state.data = [state.data[2], { ...state.data[0], age: 9 }, { key: 'd', name: 'D' }]
    await nextTick()
    expect(texts('tbody tr')).toEqual([['C', '3', 'Z'], ['A', '9', 'X'], ['D', '', '']])
    // Rows go with their keys
    expect(row('c')).toBe(rows[2])
    expect(row('a')).toBe(rows[0])
    expect(rows[1]!.isConnected).toBe(false)

    const cell = row('a').children[1]
    state.columns = [createColumns()[1], { ...createColumns()[0], title: 'Renamed', align: 'right' }]
    state.rowClassName = (record: any) => `is-${record.key}`
    state.data = [...state.data]
    await nextTick()
    expect(texts('thead tr')).toEqual([['Age', 'Renamed']])
    expect(texts('tbody tr')[1]).toEqual(['9', 'A'])
    expect(row('a').children[0]).toBe(cell)
    expect((row('a').children[1] as HTMLElement).style.textAlign).toBe('right')
    expect(row('a').className).toContain('is-a')

    state.data = []
    state.emptyText = () => el('i', 'Nothing')
    await nextTick()
    expect(host.querySelector('.vc-table-placeholder i')!.textContent).toBe('Nothing')
    expect(host.querySelector('.vc-table-placeholder td')!.getAttribute('colspan')).toBe('2')
    state.showHeader = false
    await nextTick()
    expect(host.querySelector('thead')).toBeNull()
    expect(error.mock.calls).toEqual([])
  })

  it('updates only the cell of a reactive record that changes', async () => {
    const data = reactive(createData())
    const render = vi.fn((value: any) => el('i', value))
    const columns = createColumns()
    columns[0].render = render
    const { texts, row } = mountTable({ data, columns })
    expect(render).toHaveBeenCalledTimes(3)
    const [name, age] = row('b').children
    const text = age!.firstChild

    data[1].age = 20
    await nextTick()
    expect(texts('tbody tr')[1]).toEqual(['B', '20', 'Y'])
    expect(render).toHaveBeenCalledTimes(3)

    data[1].name = 'B2'
    await nextTick()
    expect(name!.textContent).toBe('B2')
    expect(render).toHaveBeenCalledTimes(4)
    expect(age!.firstChild === text || age!.textContent === '20').toBe(true)

    data.push({ key: 'd', name: 'D' })
    data.shift()
    await nextTick()
    expect(texts('tbody tr').map(([first]) => first)).toEqual(['B2', 'C', 'D'])
  })

  it('keeps the components in cells, and unmounts them with their rows', async () => {
    const onGone = vi.fn()
    const columns = createColumns()
    columns[0].render = (_: any, record: any) => createNode(Counter, () => ({ label: record.name, onGone }))
    columns[1].title = () => createNode(Counter, () => ({ label: 'title' }))
    const { state, all, click } = mountTable({ columns })
    const counters = all('.counter')
    expect(counters.map(node => node.textContent)).toEqual(['title0', 'A0', 'B0', 'C0'])
    await click('.counter', 0)
    await click('.counter', 2)

    state.data = [...state.data].reverse()
    state.rowClassName = 'other'
    state.className = 'other'
    await nextTick()
    expect(all('.counter').map(node => node.textContent)).toEqual(['title1', 'C0', 'B1', 'A0'])
    expect(onGone).not.toHaveBeenCalled()

    state.data = state.data.slice(1)
    await nextTick()
    expect(onGone).toHaveBeenCalledTimes(1)
  })

  it('passes attributes and events with `onRow`, `onCell`, `onHeaderRow` and `onHeaderCell`', async () => {
    const log: any[] = []
    const columns = createColumns()
    columns[0].onCell = (record: any, index: number) => ({
      'data-cell': record.name,
      'style': { color: 'red' },
      'rowSpan': index === 0 ? 2 : index === 1 ? 0 : 1,
      'onClick': () => log.push(['cell', record.key]),
    })
    columns[0].onHeaderCell = (column: any) => ({ 'data-column': column.key, 'onClick': () => log.push(['header', column.key]) })
    const { state, row, all, click, host } = mountTable({
      columns,
      onRow: (record: any, index: number) => ({ 'data-index': index, 'class': 'on-row', 'onClick': () => log.push(['row', record.key]) }),
      onHeaderRow: () => ({ class: 'on-header-row' }),
    })
    expect(row('a').children[0]!.getAttribute('rowspan')).toBe('2')
    expect(row('b').children).toHaveLength(2)
    expect((row('c').children[0] as HTMLElement).style.color).toBe('red')
    expect(host.querySelector('thead tr')!.className).toBe('on-header-row')
    await click('[data-cell="A"]')
    await click('[data-column]')
    expect(log).toEqual([['cell', 'a'], ['row', 'a'], ['header', 'name']])

    state.onRow = (record: any) => ({ 'data-key': record.key, 'onClick': () => log.push('replaced') })
    await nextTick()
    expect(all('.on-row')).toHaveLength(0)
    expect(row('a').hasAttribute('data-index')).toBe(false)
    log.length = 0
    row('a').click()
    expect(log).toEqual(['replaced'])
  })

  it('hovers the row, also over a `rowSpan`', async () => {
    const columns = createColumns()
    columns[0].onCell = (_: any, index: number) => ({ rowSpan: index === 0 ? 2 : index === 1 ? 0 : 1 })
    const { row, all } = mountTable({ columns })
    const hovered = () => all('tbody tr').map(tr => tr.querySelectorAll('.vc-table-cell-row-hover').length)
    row('b').children[0]!.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(hovered()).toEqual([1, 2, 0])
    row('b').children[0]!.dispatchEvent(new MouseEvent('mouseleave'))
    await nextTick()
    expect(hovered()).toEqual([0, 0, 0])
  })

  it('renders nested headers', async () => {
    const [name, age, city] = createColumns()
    const { state, texts, all } = mountTable({ columns: [{ title: 'Group', children: [name, { title: 'Inner', children: [age] }] }, city] })
    expect(texts('thead tr')).toEqual([['Group', 'City'], ['Name', 'Inner'], ['Age']])
    expect(all('thead th').map(th => [th.getAttribute('colspan'), th.getAttribute('rowspan')])).toEqual([['2', null], [null, '3'], [null, '2'], [null, null], [null, null]])
    state.columns = [name, { ...city, hidden: true }]
    await nextTick()
    expect(texts('thead tr')).toEqual([['Name']])
    expect(texts('tbody tr')).toEqual([['A'], ['B'], ['C']])
  })

  it('expands rows and keeps their content', async () => {
    const onExpand = vi.fn()
    const onExpandedRowsChange = vi.fn()
    const { state, all, click, row } = mountTable({
      expandable: {
        expandedRowRender: (record: any, index: number, indent: number) =>
          createNode(Counter, () => ({ label: `${record.name}${index}${indent}:` })),
        rowExpandable: (record: any) => record.key !== 'c',
        onExpand,
        onExpandedRowsChange,
      },
    })
    const icons = all('.vc-table-row-expand-icon')
    expect(icons.map(icon => icon.className.split('-').at(-1))).toEqual(['collapsed', 'collapsed', 'spaced'])
    await click('.vc-table-row-expand-icon', 1)
    expect(onExpand).toHaveBeenCalledWith(true, expect.objectContaining({ key: 'b' }))
    expect(onExpandedRowsChange).toHaveBeenLastCalledWith(['b'])
    expect(all('.vc-table-row-expand-icon')).toEqual(icons)
    expect(icons[1]!.className).toContain('vc-table-row-expanded')
    const content = row('b').nextElementSibling as HTMLElement
    expect(content.className).toContain('vc-table-expanded-row vc-table-expanded-row-level-1')
    expect(content.textContent!.trim()).toBe('B11:0')

    await click('.counter')
    await click('.vc-table-row-expand-icon', 1)
    expect(content.style.display).toBe('none')
    await click('.vc-table-row-expand-icon', 1)
    expect(content.style.display).toBe('')
    expect(all('.counter').map(node => node.textContent)).toEqual(['B11:1'])

    state.expandable = { ...state.expandable, expandedRowKeys: ['a'] }
    await nextTick()
    expect(content.style.display).toBe('none')
    expect(row('a').nextElementSibling!.textContent!.trim()).toBe('A01:0')
  })

  it('shows tree data with a custom icon, and expands on a click on the row', async () => {
    const data = [{ key: 'p', name: 'P', children: [{ key: 'q', name: 'Q', children: [{ key: 'r', name: 'R' }] }] }, { key: 's', name: 'S' }]
    const expandIcon = vi.fn((info: any) => createNode(Counter, () => ({ label: `${info.expandable ? info.expanded : '-'}` })))
    const { all, click, row, state } = mountTable({ data, expandable: { expandIcon, expandRowByClick: true, defaultExpandedRowKeys: ['p'] } })
    expect(all('[data-row-key]').map(tr => tr.dataset.rowKey)).toEqual(['p', 'q', 's'])
    expect(row('q').querySelector<HTMLElement>('.vc-table-row-indent')!.style.paddingLeft).toBe('15px')
    const icons = all('.counter')
    expect(icons.map(icon => icon.textContent)).toEqual(['true0', 'false0', '-0'])

    row('q').click()
    await nextTick()
    expect(all('[data-row-key]').map(tr => tr.dataset.rowKey)).toEqual(['p', 'q', 'r', 's'])
    expect(row('q').querySelector('.counter')).toBe(icons[1])
    expect(icons[1]!.textContent).toBe('true0')
    await click('[data-row-key="p"]')
    expect(all('[data-row-key]').map(tr => tr.dataset.rowKey)).toEqual(['p', 's'])

    state.expandable = {}
    await nextTick()
    expect(all('.counter')).toHaveLength(0)
    expect(all('.vc-table-row-expand-icon')).toHaveLength(2)
  })

  it('expands all rows from the header, with `components.ExpandIcon`', async () => {
    const ExpandIcon = markRaw(Object.assign((props: ExpandIconProps<any>) => {
      const node = el('u', '', 'icon')
      node.dataset.type = props.type
      node.onclick = event => props.onClick?.(event)
      return node
    }, { __vapor: true, props: ['type', 'record', 'expanded', 'expandable', 'prefixCls', 'onClick', 'onExpand'] })) as any
    const { all, click } = mountTable({
      components: { ExpandIcon },
      expandable: { showExpandAll: true, expandedRowRender: (record: any) => record.name },
    })
    expect(all('.icon').map(icon => icon.dataset.type)).toEqual(['all', 'row', 'row', 'row'])
    await click('.icon')
    expect(all('.vc-table-expanded-row').map(tr => tr.textContent!.trim())).toEqual(['A', 'B', 'C'])
    await click('.icon', 2)
    expect(all('.vc-table-expanded-row').map(tr => tr.style.display)).toEqual(['', 'none', ''])
  })

  it('renders a summary, in the place that `fixed` says', async () => {
    const Sum = Table.Summary as any
    const totals = (data: readonly any[]) => () => createNode(Totals, () => ({ data }))
    const { host, state, all, click } = mountTable({ summary: (data: readonly any[]) => createNode(Sum, () => ({}), { default: totals(data) }) })
    expect(Sum).toBe(Summary)
    expect(host.querySelector('.vc-table-content tfoot')!.className).toBe('vc-table-summary')
    expect(all('tfoot td').map(td => [td.textContent!.trim(), td.getAttribute('colspan')])).toEqual([['total0', null], ['3', '2']])
    expect(all('tfoot td')[1]!.style.textAlign).toBe('right')
    await click('.counter')
    expect(all('.counter')[0]!.textContent).toBe('total1')

    state.scroll = { y: 100 }
    state.summary = (data: readonly any[]) => createNode(Sum, () => ({ fixed: true }), { default: totals(data) })
    await nextTick()
    await nextTick()
    expect(host.querySelector('.vc-table-body tfoot')).toBeNull()
    expect(host.querySelector('.vc-table-summary tfoot td')!.textContent!.trim()).toBe('total0')
    state.summary = (data: readonly any[]) => createNode(Sum, () => ({ fixed: 'top' }), { default: totals(data) })
    await nextTick()
    await nextTick()
    expect(host.querySelector('.vc-table-header tfoot')).toBeTruthy()
    state.summary = undefined
    await nextTick()
    await nextTick()
    expect(host.querySelector('tfoot')).toBeNull()
    expect(all('.counter')).toHaveLength(0)
  })

  it('moves the summary when only `fixed` changes', async () => {
    const fixed = ref<any>('bottom')
    const summary = (data: readonly any[]) =>
      createNode(Summary, () => ({ fixed: fixed.value }), { default: () => createNode(Totals, () => ({ data })) })
    const { host } = mountTable({ scroll: { y: 100 }, summary })
    for (const [value, parent] of [['top', '.vc-table-header'], ['bottom', 'div.vc-table-summary'], [false, '.vc-table-body'], [true, 'div.vc-table-summary']] as const) {
      fixed.value = value
      await nextTick()
      await nextTick()
      expect(host.querySelectorAll('tfoot')).toHaveLength(1)
      expect(host.querySelector(`${parent} tfoot td`)?.textContent!.trim()).toBe('total0')
    }
  })

  it('fixes the header and columns, and syncs the scroll', async () => {
    const onScroll = vi.fn()
    const columns = createColumns()
    columns[0].fixed = 'start'
    columns[2].fixed = 'end'
    columns[2].width = 50
    const { host, instance, state, all } = mountTable({ columns, scroll: { x: 1000, y: 100 }, sticky: true, onScroll })
    await nextTick()
    const header = host.querySelector<HTMLElement>('.vc-table-header')!
    const body = host.querySelector<HTMLElement>('.vc-table-body')!
    expect(body.style.maxHeight).toBe('100px')
    expect(header.className).toContain('vc-table-sticky-holder')
    expect(host.firstElementChild!.className).toContain('vc-table-has-fix-start vc-table-has-fix-end')
    const [start, , end] = all('[data-row-key="a"] td')
    expect(start!.className).toContain('vc-table-cell-fix-start')
    expect(start!.style.insetInlineStart).toBe('0px')
    expect(end!.className).toContain('vc-table-cell-fix-end')
    // The measure row has the titles
    expect([...host.querySelector('.vc-table-measure-row')!.children].map(td => td.textContent!.trim())).toEqual(['Name', 'Age', 'City'])

    Object.defineProperties(body, { scrollWidth: { value: 1000 }, clientWidth: { value: 200 } })
    body.scrollLeft = 30
    body.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(onScroll).toHaveBeenCalledTimes(1)
    expect(header.scrollLeft).toBe(30)
    expect(host.firstElementChild!.className).toContain('vc-table-fix-start-shadow-show')
    expect(start!.className).toContain('vc-table-cell-fix-start-shadow-show')

    const scrollTo = body.scrollTo = vi.fn() as any
    const scrollIntoView = vi.fn()
    all('[data-row-key="b"]')[0]!.scrollIntoView = scrollIntoView
    expect(instance.nativeElement).toBe(host.firstElementChild)
    instance.scrollTo({ top: 12 })
    expect(scrollTo).toHaveBeenCalledWith({ top: 12 })
    instance.scrollTo({ index: 1 })
    expect(scrollIntoView).toHaveBeenCalledTimes(1)

    // The body and its rows are other elements without `scroll.y`
    state.scroll = undefined
    state.sticky = false
    await nextTick()
    await nextTick()
    expect(host.querySelector('.vc-table-header')).toBeNull()
    expect(all('tbody td').map(td => td.textContent!.trim()).slice(0, 3)).toEqual(['A', '1', 'X'])
    const nextScrollTo = host.querySelector<HTMLElement>('.vc-table-content')!.scrollTo = vi.fn() as any
    instance.scrollTo({ top: 0 })
    expect(nextScrollTo).toHaveBeenCalledTimes(1)
  })

  it('accepts custom elements and components', async () => {
    const { host, state, all } = mountTable({
      components: { table: 'section', header: { wrapper: 'header' }, body: { row: markRaw(Row), cell: 'th' } },
      onRow: (record: any) => ({ tag: record.key }),
    })
    expect(host.querySelector('section > header')).toBeTruthy()
    expect(all('.custom-row').map(row => row.textContent!.replace(/\s+/g, ' ').trim())).toEqual(['A1Xa', 'B2Yb', 'C3Zc'])
    expect(all('tbody th')).toHaveLength(9)
    state.components = {}
    await nextTick()
    expect(all('tbody td')).toHaveLength(9)
  })

  it('customizes cells with `bodyCell` and `headerCell`', async () => {
    const suffix = ref('!')
    const bodyCell = vi.fn(({ column, text, record }: any) => column.key === 'name' ? el('i', `${text}${record.age}${suffix.value}`) : undefined)
    const { state, texts } = mountTable({ bodyCell, headerCell: ({ column }: any) => column.key === 'age' ? el('i', 'Years') : undefined })
    expect(texts('thead tr')).toEqual([['Name', 'Years', 'City']])
    expect(texts('tbody tr')[0]).toEqual(['A1!', '1', 'X'])
    bodyCell.mockClear()
    suffix.value = '?'
    await nextTick()
    expect(texts('tbody tr')[2]).toEqual(['C3?', '3', 'Z'])
    expect(bodyCell).toHaveBeenCalledTimes(3)
    state.bodyCell = undefined
    await nextTick()
    expect(texts('tbody tr')[0]).toEqual(['A', '1', 'X'])
  })

  it('asks `shouldCellUpdate`', async () => {
    const columns = createColumns()
    const text = ref('1')
    columns[0].render = (value: any) => el('i', value + text.value)
    columns[0].shouldCellUpdate = (next: any, prev: any) => next.name !== prev.name
    const { state, texts } = mountTable({ columns })
    text.value = '2'
    state.data = state.data.map((record: any) => ({ ...record, name: record.key === 'b' ? 'changed' : record.name }))
    await nextTick()
    expect(texts('tbody tr').map(([name]) => name)).toEqual(['A1', 'changed2', 'C1'])
  })

  it('resizes columns', async () => {
    const onResizeColumn = vi.fn()
    const columns = createColumns()
    columns[0].resizable = true
    const { host, all } = mountTable({ columns, tableLayout: 'fixed', onResizeColumn })
    const handles = all('.vc-table-resize-handle')
    expect(handles).toHaveLength(1)
    const rect = (width: number) => ({ left: 0, right: width, width, top: 0, bottom: 10, height: 10 }) as DOMRect
    vi.spyOn(host.querySelector('.vc-table')!, 'getBoundingClientRect').mockReturnValue(rect(600))
    vi.spyOn(host.querySelector('thead th')!, 'getBoundingClientRect').mockReturnValue(rect(100))
    handles[0]!.dispatchEvent(new MouseEvent('mousedown', { button: 0, clientX: 98, bubbles: true }))
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 148 }))
    expect(host.querySelector<HTMLElement>('.vc-table-resize-proxy')!.style.display).toBe('block')
    document.dispatchEvent(new MouseEvent('mouseup', { clientX: 148 }))
    await nextTick()
    expect(onResizeColumn).toHaveBeenCalledWith(150, expect.objectContaining({ key: 'name' }), 'name')
    expect(host.querySelector('col')!.style.width).toBe('150px')
  })

  it('renders only the rows in view with VirtualTable', async () => {
    const onScroll = vi.fn()
    const data = Array.from({ length: 200 }, (_, i) => shallowReactive({ key: i, name: `n${i}`, age: i, city: 'X' }))
    const columns = createColumns()
    columns[2].width = 100
    columns[1].onCell = (_: any, index: number) => ({ rowSpan: index === 0 ? 3 : index < 3 ? 0 : 1 })
    const { state, instance, all, texts, row } = mountTable({ data, columns, scroll: { x: 280, y: 100 }, listItemHeight: 20, onScroll }, VirtualTable)
    await nextTick()
    const shown = () => all('.vc-table-row:not(.vc-table-row-extra)').map(item => item.dataset.rowKey)
    expect(shown()).toEqual(['0', '1', '2', '3', '4', '5', '6'])
    expect(all('.vc-table-row-extra')).toHaveLength(1)
    expect(texts('.vc-table-row[data-row-key="4"]')).toEqual([['n4', '4', 'X']])

    data[4]!.name = 'changed'
    await nextTick()
    expect(row('4').children[0]!.textContent).toBe('changed')

    instance.scrollTo({ top: 2000 })
    await nextTick()
    expect(shown()).toContain('100')
    expect(shown()).not.toContain('4')

    expect(all('.vc-table-row-extra')).toHaveLength(0)

    const holder = all('.vc-table-tbody-virtual-holder')[0]!
    holder.scrollTop = 0
    holder.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(onScroll).toHaveBeenCalled()
    expect(shown()).toContain('0')
    state.data = data.slice(0, 2)
    await nextTick()
    expect(shown()).toEqual(['0', '1'])
  })

  it('warns about columns as child elements', () => {
    const { texts } = mountTable({ columns: undefined }, Table, { default: () => createNode(Column, () => ({ title: 'A', dataIndex: 'a' })) })
    expect(texts('thead tr')).toEqual([['']])
    expect(error).toHaveBeenCalledTimes(1)
    expect(error.mock.calls[0]![0]).toContain('Children cannot be read')
  })

  it('unmounts what it has created, as a table in a table', async () => {
    const onGone = vi.fn()
    const columns = createColumns()
    columns[0].render = (value: any) => createNode(Counter, () => ({ label: value, onGone }))
    const { state, host } = mountTable({
      footer: () => createNode(Table, () => ({
        columns,
        data: createData(),
        title: () => createNode(Counter, () => ({ onGone })),
        expandable: { defaultExpandAllRows: true, expandedRowRender: () => createNode(Counter, () => ({ onGone })) },
        scroll: { x: 100, y: 100 },
        sticky: true,
      })),
    })
    await nextTick()
    expect(host.querySelectorAll('.counter')).toHaveLength(7)
    state.footer = undefined
    await nextTick()
    expect(host.querySelectorAll('.counter')).toHaveLength(0)
    expect(onGone).toHaveBeenCalledTimes(7)
  })

  // Both need the root element to be the root of the component
  it.each([undefined, { x: 100 }])('takes `v-show` and scoped styles (scroll: %s)', async (scroll) => {
    const { host, state } = mountVapor(Hidden, { shown: false, scroll } as any)
    const root = host.querySelector<HTMLElement>('.vc-table')!
    expect(root.style.display).toBe('none')
    expect(root.getAttributeNames().some(name => name.startsWith('data-v-'))).toBe(true)
    state.shown = true
    await nextTick()
    expect(root.style.display).toBe('')
  })
})
