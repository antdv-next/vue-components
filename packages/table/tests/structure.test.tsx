// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick, shallowReactive, shallowRef } from 'vue'
import Table, { INTERNAL_HOOKS, Summary, SummaryCell, SummaryRow, VirtualTable } from '../src'

const data = [
  { key: 'a', name: 'A', age: 1, city: 'X' },
  { key: 'b', name: 'B', age: 2, city: 'Y' },
]
const columns = [
  { title: 'Name', dataIndex: 'name', key: 'name' },
  { title: 'Age', dataIndex: 'age', key: 'age' },
]

function render(props: Record<string, any>, children?: any) {
  const state = shallowReactive<Record<string, any>>({ columns, data, ...props })
  const wrapper = mount(() => h(Table as any, state, children))
  return { wrapper, state }
}

/** The texts of the cells, by row. */
function texts(wrapper: any, selector: string) {
  return wrapper.findAll(selector).map((row: any) => row.findAll('th, td').map((cell: any) => cell.text()))
}

function attributes(el: Element) {
  return Object.fromEntries(Array.from(el.attributes, ({ name, value }) => [name, value]))
}

describe('table structure', () => {
  it('renders the wrappers, the header and the body', async () => {
    const { wrapper, state } = render({ 'id': 'one', 'class': 'outer', 'className': 'own', 'style': { color: 'red' }, 'data-x': '1', 'aria-label': 'L' })
    const root = wrapper.find('.vc-table').element
    expect(attributes(root)).toEqual({ 'class': 'vc-table own outer', 'style': 'color: red;', 'id': 'one', 'data-x': '1', 'aria-label': 'L' })
    expect(root.children).toHaveLength(1)
    expect(root.firstElementChild!.className).toBe('vc-table-container')
    const content = root.firstElementChild!.firstElementChild!
    expect(content.className).toBe('vc-table-content')
    const table = content.firstElementChild!
    expect(table.tagName).toBe('TABLE')
    expect(attributes(table)).toEqual({ 'style': 'table-layout: auto;', 'aria-label': 'L' })
    expect(Array.from(table.children, el => [el.tagName, el.className])).toEqual([
      ['THEAD', 'vc-table-thead'],
      ['TBODY', 'vc-table-tbody'],
    ])
    expect(texts(wrapper, 'thead tr')).toEqual([['Name', 'Age']])
    expect(texts(wrapper, 'tbody tr')).toEqual([['A', '1'], ['B', '2']])
    expect(attributes(wrapper.find('tbody tr').element)).toEqual({ 'data-row-key': 'a', 'class': 'vc-table-row vc-table-row-level-0' })
    expect(attributes(wrapper.find('tbody td').element)).toEqual({ class: 'vc-table-cell', scope: 'row' })
    expect(attributes(wrapper.find('thead th').element)).toMatchObject({ class: 'vc-table-cell', scope: 'col' })

    state.id = undefined
    delete state['data-x']
    state.prefixCls = 'my'
    await nextTick()
    expect(wrapper.find('.my').attributes()).toEqual({ 'class': 'my own outer', 'style': 'color: red;', 'aria-label': 'L' })
    expect(wrapper.find('tbody td').classes()).toEqual(['my-cell'])
  })

  it('spreads nested headers over rows and columns', async () => {
    const nested = [
      { title: 'Name', dataIndex: 'name', key: 'name' },
      {
        title: 'Info',
        key: 'info',
        className: 'info',
        children: [
          { title: 'Age', dataIndex: 'age', key: 'age' },
          { title: 'Place', key: 'place', children: [{ title: 'City', dataIndex: 'city', key: 'city' }] },
        ],
      },
    ]
    const { wrapper, state } = render({ columns: nested })
    const cells = () => wrapper.findAll('thead tr').map(row => row.findAll('th').map((cell) => {
      const { colspan, rowspan, scope } = cell.attributes()
      return [cell.text(), colspan, rowspan, scope]
    }))
    expect(cells()).toEqual([
      [['Name', undefined, '3', 'col'], ['Info', '2', undefined, 'colgroup']],
      [['Age', undefined, '2', 'col'], ['Place', undefined, undefined, 'col']],
      [['City', undefined, undefined, 'col']],
    ])
    expect(wrapper.findAll('thead .info')).toHaveLength(1)
    expect(texts(wrapper, 'tbody tr')).toEqual([['A', '1', 'X'], ['B', '2', 'Y']])

    state.columns = [nested[0], { ...nested[1], children: nested[1]!.children!.slice(0, 1) }]
    await nextTick()
    expect(cells()).toEqual([
      [['Name', undefined, '2', 'col'], ['Info', undefined, undefined, 'col']],
      [['Age', undefined, undefined, 'col']],
    ])
    state.columns = [{ title: 'Both', colSpan: 2, dataIndex: 'name', key: 'name' }, { title: 'Hidden', colSpan: 0, dataIndex: 'age', key: 'age' }]
    await nextTick()
    expect(cells()).toEqual([[['Both', '2', undefined, 'colgroup']]])
    expect(texts(wrapper, 'tbody tr')).toEqual([['A', '1'], ['B', '2']])
  })

  it('merges cells with `onCell`', async () => {
    const onCell = (_: any, index?: number) => index === 0 ? { rowSpan: 2, class: 'merged' } : { rowSpan: 0 }
    const { wrapper, state } = render({ columns: [{ ...columns[0], onCell }, columns[1]] })
    expect(texts(wrapper, 'tbody tr')).toEqual([['A', '1'], ['2']])
    expect(wrapper.find('tbody td').attributes('rowspan')).toBe('2')
    expect(wrapper.find('tbody td').classes()).toContain('merged')

    state.columns = [{ ...columns[0], onCell: () => ({ colSpan: 2 }) }, { ...columns[1], onCell: () => ({ colSpan: 0 }) }]
    await nextTick()
    expect(texts(wrapper, 'tbody tr')).toEqual([['A'], ['B']])
    expect(wrapper.find('tbody td').attributes('colspan')).toBe('2')

    state.columns = columns
    await nextTick()
    expect(texts(wrapper, 'tbody tr')).toEqual([['A', '1'], ['B', '2']])
    expect(wrapper.find('tbody td').attributes()).toEqual({ class: 'vc-table-cell', scope: 'row' })
  })

  it('merges cells with the legacy result of `render`', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const legacy = (value: any, _: any, index: number) => ({
      children: `${value}!`,
      props: { rowSpan: index === 0 ? 2 : 0, className: 'legacy', style: { color: 'red' }, id: `cell-${index}` },
    })
    const { wrapper, state } = render({ columns: [{ ...columns[0], render: legacy }, columns[1]] })
    expect(texts(wrapper, 'tbody tr')).toEqual([['A!', '1'], ['2']])
    expect(wrapper.find('tbody td').attributes()).toMatchObject({ rowspan: '2', id: 'cell-0', style: 'color: red;' })
    expect(wrapper.find('tbody td').classes()).toContain('legacy')

    state.columns = [{ ...columns[0], render: (value: any) => ({ props: { children: `${value}?` } }) }, columns[1]]
    await nextTick()
    expect(texts(wrapper, 'tbody tr')).toEqual([['A?', '1'], ['B?', '2']])
    expect(wrapper.find('tbody td').attributes('rowspan')).toBeUndefined()
    error.mockRestore()
  })

  it('passes attributes and listeners of `onRow`, `onCell`, `onHeaderRow` and `onHeaderCell`', async () => {
    const onClick = vi.fn()
    const { wrapper, state } = render({
      onRow: (record: any, index: number) => ({ 'class': 'r', 'className': 'rn', 'style': { color: 'red' }, 'data-index': index, 'onClick': () => onClick('row', record.key) }),
      onHeaderRow: (cols: any[], index: number) => ({ 'data-count': cols.length, 'data-index': index, 'className': 'hr', 'onClick': () => onClick('headerRow') }),
      columns: [{
        ...columns[0],
        className: 'col',
        align: 'right',
        onCell: (record: any) => ({ 'title': record.name, 'data-cell': 1, 'className': 'cn', 'style': { color: 'blue' }, 'onClick': () => onClick('cell') }),
        onHeaderCell: (column: any) => ({ 'data-key': column.key, 'class': 'hc', 'onClick': () => onClick('headerCell') }),
      }],
    })
    const row = wrapper.find('tbody tr')
    expect(row.attributes()).toEqual({ 'data-row-key': 'a', 'data-index': '0', 'class': 'r vc-table-row vc-table-row-level-0 rn r r', 'style': 'color: red;' })
    expect(row.find('td').attributes()).toEqual({ 'title': 'A', 'scope': 'row', 'data-cell': '1', 'class': 'vc-table-cell col cn', 'style': 'color: blue; text-align: right;' })
    expect(wrapper.find('thead tr').attributes()).toEqual({ 'data-count': '1', 'data-index': '0', 'class': 'hr' })
    expect(wrapper.find('thead th').attributes()).toMatchObject({ 'data-key': 'name', 'scope': 'col', 'style': 'text-align: right;' })
    expect(wrapper.find('thead th').classes()).toEqual(expect.arrayContaining(['vc-table-cell', 'col', 'hc']))

    await new Promise(resolve => setTimeout(resolve, 5))
    await row.find('td').trigger('click')
    await wrapper.find('thead th').trigger('click')
    expect(onClick.mock.calls).toEqual([['cell'], ['row', 'a'], ['headerCell'], ['headerRow']])

    state.onRow = undefined
    state.onHeaderRow = undefined
    state.columns = columns
    await nextTick()
    const { style: _rowStyle, ...rowAttributes } = wrapper.find('tbody tr').attributes()
    expect(rowAttributes).toEqual({ 'data-row-key': 'a', 'class': 'vc-table-row vc-table-row-level-0' })
    const { style: _cellStyle, ...cellAttributes } = wrapper.find('tbody td').attributes()
    expect(cellAttributes).toEqual({ class: 'vc-table-cell', scope: 'row' })
    await wrapper.find('tbody td').trigger('click')
    expect(onClick).toHaveBeenCalledTimes(4)
  })

  it('uses custom components', async () => {
    const tag = (name: string) => (props: any, { slots }: any) => h(name, { ...props, 'data-custom': '' }, slots.default?.())
    const components = {
      table: tag('table'),
      header: { wrapper: tag('thead'), row: tag('tr'), cell: tag('th') },
      body: { wrapper: tag('tbody'), row: tag('tr'), cell: tag('td') },
    }
    const { wrapper, state } = render({ components, scroll: { x: 100 } })
    expect(wrapper.findAll('[data-custom]').map(el => el.element.tagName)).toEqual([
      'TABLE',
      'THEAD',
      'TR',
      'TH',
      'TH',
      'TBODY',
      'TR',
      'TD',
      'TD',
      'TR',
      'TD',
      'TD',
    ])
    expect(texts(wrapper, 'tbody tr[data-custom]')).toEqual([['A', '1'], ['B', '2']])
    expect(wrapper.find('tbody tr[data-custom]').attributes()).toMatchObject({ 'data-row-key': 'a', 'class': 'vc-table-row vc-table-row-level-0' })

    state.data = [{ ...data[0], name: 'A2' }, data[1]]
    await nextTick()
    expect(texts(wrapper, 'tbody tr[data-custom]')).toEqual([['A2', '1'], ['B', '2']])

    state.components = { table: 'section' }
    await nextTick()
    expect(wrapper.findAll('[data-custom]')).toHaveLength(0)
    expect(wrapper.find('section').exists()).toBe(true)
  })

  it('shows title, footer, caption and the empty text', async () => {
    const { wrapper, state } = render({
      title: (rows: any[]) => `${rows.length} rows`,
      footer: () => h('i', 'foot'),
      caption: 'Cap',
      classNames: { title: 't', footer: 'f', section: 's', content: 'c', body: { wrapper: 'bw', row: 'br', cell: 'bc' }, header: { wrapper: 'hw', row: 'hr', cell: 'hc' } },
      styles: { title: { color: 'red' }, section: { color: 'blue' }, body: { row: { color: 'red' }, cell: { color: 'green' } }, header: { cell: { color: 'pink' } } },
    })
    const root = wrapper.find('.vc-table').element
    expect(Array.from(root.children, el => [el.className, el.textContent])).toEqual([
      ['vc-table-title t', '2 rows'],
      ['vc-table-container s', 'CapNameAgeA1B2'],
      ['vc-table-footer f', 'foot'],
    ])
    expect(wrapper.find('.vc-table-title').attributes('style')).toBe('color: red;')
    expect(wrapper.find('.vc-table-container').attributes('style')).toBe('color: blue;')
    expect(wrapper.find('table').element.firstElementChild!.outerHTML.replace(/<!--.*?-->/g, '')).toBe('<caption class="vc-table-caption">Cap</caption>')
    expect(wrapper.findAll('.bw, .br, .bc, .hw, .hr, .hc').map(el => el.element.tagName)).toEqual(['THEAD', 'TR', 'TH', 'TH', 'TBODY', 'TR', 'TD', 'TD', 'TR', 'TD', 'TD'])
    expect(wrapper.find('.bc').attributes('style')).toBe('color: green;')
    expect(wrapper.find('.hc').attributes('style')).toBe('color: pink;')

    state.data = []
    state.footer = undefined
    await nextTick()
    expect(wrapper.find('.vc-table-title').text()).toBe('0 rows')
    expect(wrapper.find('.vc-table-footer').exists()).toBe(false)
    expect(wrapper.find('.vc-table-placeholder td').attributes('colspan')).toBe('2')
    expect(wrapper.find('.vc-table-placeholder').text()).toBe('No Data')
    state.emptyText = () => h('b', 'none')
    await nextTick()
    expect(wrapper.find('.vc-table-placeholder b').text()).toBe('none')
    state.data = data
    state.showHeader = false
    await nextTick()
    expect(wrapper.find('.vc-table-placeholder').exists()).toBe(false)
    expect(wrapper.find('thead').exists()).toBe(false)
    expect(texts(wrapper, 'tbody tr')).toEqual([['A', '1'], ['B', '2']])
  })

  it('shows a summary in the table, or fixed below or above it', async () => {
    const summary = (fixed?: any) => (rows: readonly any[]) => (
      <Summary fixed={fixed}>
        <SummaryRow className="sr">
          <SummaryCell index={0} className="sc" align="right">Total</SummaryCell>
          <SummaryCell index={1}>{rows.length}</SummaryCell>
        </SummaryRow>
      </Summary>
    )
    const { wrapper, state } = render({ summary: summary() })
    const foot = () => wrapper.find('tfoot')
    expect(foot().element.parentElement!.lastElementChild).toBe(foot().element)
    expect(foot().classes()).toEqual(['vc-table-summary'])
    expect(texts(wrapper, 'tfoot tr')).toEqual([['Total', '2']])
    expect(wrapper.find('.sr').element.tagName).toBe('TR')
    expect(wrapper.find('.sc').attributes()).toEqual({ class: 'vc-table-cell sc', style: 'text-align: right;' })

    state.data = data.slice(1)
    await nextTick()
    expect(texts(wrapper, 'tfoot tr')).toEqual([['Total', '1']])

    state.scroll = { y: 100 }
    await nextTick()
    await nextTick()
    expect(foot().element.closest('.vc-table-body')).toBeTruthy()
    state.summary = summary(true)
    await nextTick()
    await nextTick()
    const container = wrapper.find('.vc-table-container').element
    expect(foot().element.closest('div')!.className).toBe('vc-table-summary')
    expect(container.lastElementChild).toBe(foot().element.closest('div'))
    state.summary = summary('top')
    await nextTick()
    await nextTick()
    expect(foot().element.closest('div')!.className).toBe('vc-table-header')
    state.summary = () => 'plain'
    await nextTick()
    expect(foot().text()).toBe('plain')
    state.summary = undefined
    await nextTick()
    expect(foot().exists()).toBe(false)
  })

  it('splits the header off when it is fixed or sticky', async () => {
    const { wrapper, state } = render({ scroll: { y: 100 } })
    const parts = () => Array.from(wrapper.find('.vc-table-container').element.children, el => el.className)
    await nextTick()
    expect(wrapper.find('.vc-table').classes()).toContain('vc-table-fixed-header')
    expect(parts()).toEqual(['vc-table-header', 'vc-table-body'])
    expect(wrapper.findAll('table')).toHaveLength(2)
    expect(wrapper.find('.vc-table-body').attributes('style')).toBe('overflow-y: scroll; max-height: 100px;')
    expect(wrapper.find('.vc-table-body table').attributes('style')).toBe('table-layout: fixed;')
    expect(wrapper.find('.vc-table-body thead').exists()).toBe(false)
    expect(wrapper.find('.vc-table-body .vc-table-measure-row').element.children).toHaveLength(2)

    state.scroll = undefined
    state.sticky = { offsetHeader: 10 }
    await nextTick()
    await nextTick()
    expect(parts()).toEqual(['vc-table-header vc-table-sticky-holder', 'vc-table-body'])
    expect(wrapper.find('.vc-table-header').attributes('style')).toBe('overflow: hidden; top: 10px;')
    expect(wrapper.find('.vc-table').attributes('style')).toBe('--columns-count: 2;')
    state.showHeader = false
    await nextTick()
    expect(parts()).toEqual(['vc-table-body'])
    state.sticky = false
    state.showHeader = undefined
    await nextTick()
    expect(parts()).toEqual(['vc-table-content'])
    expect(texts(wrapper, 'thead tr')).toEqual([['Name', 'Age']])
  })

  it('marks fixed columns', async () => {
    const fixed = [
      { ...columns[0], fixed: 'left', width: 10 },
      { title: 'City', dataIndex: 'city', key: 'city' },
      { ...columns[1], fixed: 'right', width: 20, ellipsis: true },
    ]
    const { wrapper, state } = render({ columns: fixed, scroll: { x: 1000 } })
    await nextTick()
    expect(wrapper.find('.vc-table').classes()).toEqual(expect.arrayContaining(['vc-table-fixed-column', 'vc-table-scroll-horizontal', 'vc-table-has-fix-start', 'vc-table-has-fix-end']))
    const cells = wrapper.findAll('tbody tr.vc-table-row')[0]!.findAll('td')
    expect(cells.map(cell => cell.classes())).toEqual([
      ['vc-table-cell', 'vc-table-cell-fix', 'vc-table-cell-fix-start', 'vc-table-cell-fix-start-shadow'],
      ['vc-table-cell'],
      ['vc-table-cell', 'vc-table-cell-fix', 'vc-table-cell-fix-end', 'vc-table-cell-fix-end-shadow', 'vc-table-cell-ellipsis'],
    ])
    expect(cells[2]!.attributes('title')).toBe('1')
    expect(cells[2]!.find('span').attributes('class')).toBe('vc-table-cell-content')
    expect(wrapper.findAll('col').map(col => col.attributes('style'))).toEqual(['width: 10px;', undefined, 'width: 20px;'])
    expect(wrapper.find('table').attributes('style')).toBe('width: 1000px; min-width: 100%; table-layout: fixed;')

    state.columns = columns
    state.scroll = undefined
    await nextTick()
    expect(wrapper.find('.vc-table').classes()).toEqual(['vc-table'])
    expect(wrapper.find('colgroup').exists()).toBe(false)
  })

  it('takes the title of an ellipsis cell from its content', async () => {
    const { wrapper, state } = render({ columns: [{ ...columns[0], ellipsis: true }] })
    const title = () => wrapper.find('tbody td').attributes('title')
    expect(title()).toBe('A')
    expect(wrapper.find('table').attributes('style')).toBe('table-layout: fixed;')
    state.columns = [{ ...columns[0], ellipsis: true, render: (value: string) => h('b', `${value}!`) }]
    await nextTick()
    expect(title()).toBe('A!')
    state.columns = [{ ...columns[0], ellipsis: { showTitle: false } }]
    await nextTick()
    expect(title()).toBeUndefined()
    expect(wrapper.find('thead th').attributes('title')).toBe('Name')
  })

  it('renders what `render` returns: nothing, text, nodes and lists', async () => {
    const { wrapper, state } = render({ data: data.slice(0, 1) })
    const cell = () => wrapper.find('tbody td').element
    const html = () => cell().innerHTML.replace(/<!--.*?-->/g, '')
    const setRender = async (fn: any) => {
      state.columns = [{ ...columns[0], render: fn }]
      await nextTick()
      return html()
    }
    expect(html()).toBe('A')
    expect(await setRender(() => null)).toBe('')
    expect(await setRender(() => 0)).toBe('0')
    expect(await setRender(() => false)).toBe('')
    expect(await setRender(() => <i>node</i>)).toBe('<i>node</i>')
    expect(await setRender(() => ['a', <i>b</i>, null, 1])).toBe('a<i>b</i>1')
    expect(await setRender(() => '')).toBe('')
    expect(await setRender((_: any, record: any, index: number) => `${record.age}-${index}`)).toBe('1-0')
    expect(await setRender(undefined)).toBe('A')
    state.data = [{ key: 'a', name: { nested: true } }]
    await nextTick()
    expect(html()).toBe('')
    state.columns = [{ title: 'N', key: 'n', dataIndex: ['name', 'nested'], render: (value: any) => String(value) }]
    await nextTick()
    expect(html()).toBe('true')
  })

  it('expands rows, and indents nested ones', async () => {
    const onExpand = vi.fn()
    const { wrapper, state } = render({
      expandable: { expandedRowRender: (record: any, index: number, indent: number, expanded: boolean) => `${record.key}-${index}-${indent}-${expanded}`, onExpand, expandedRowClassName: 'er' },
    })
    await new Promise(resolve => setTimeout(resolve, 5))
    expect(wrapper.find('col.vc-table-expand-icon-col').exists()).toBe(true)
    const icon = wrapper.find('tbody .vc-table-row-expand-icon')
    expect(icon.classes()).toContain('vc-table-row-collapsed')
    await icon.trigger('click')
    expect(onExpand.mock.calls).toEqual([[true, data[0]]])
    const expandedRow = wrapper.find('.vc-table-expanded-row')
    expect(expandedRow.attributes('class')).toBe('vc-table-expanded-row vc-table-expanded-row-level-1 er')
    expect(expandedRow.element.previousElementSibling!.getAttribute('data-row-key')).toBe('a')
    expect(expandedRow.find('td').attributes('colspan')).toBe('3')
    expect(expandedRow.text()).toBe('a-0-1-true')
    await wrapper.find('tbody .vc-table-row-expand-icon').trigger('click')
    expect(expandedRow.attributes('style')).toBe('display: none;')

    state.expandable = undefined
    state.data = [{ key: 'p', name: 'P', age: 1, children: [{ key: 'c', name: 'C', age: 2 }] }]
    await nextTick()
    expect(texts(wrapper, 'tbody tr')).toEqual([['P', '1']])
    await wrapper.find('tbody .vc-table-row-expand-icon').trigger('click')
    expect(texts(wrapper, 'tbody tr')).toEqual([['P', '1'], ['C', '2']])
    const child = wrapper.findAll('tbody tr')[1]!
    expect(child.classes()).toContain('vc-table-row-level-1')
    expect(child.find('.vc-table-row-indent').attributes()).toEqual({ style: 'padding-left: 15px;', class: 'vc-table-row-indent indent-level-1' })
    expect(child.find('.vc-table-row-expand-icon').classes()).toContain('vc-table-row-spaced')
    expect(child.find('td').classes()).toContain('vc-table-cell-with-append')
  })

  it('wraps the measure row', async () => {
    const { wrapper } = render({ scroll: { x: 100 }, measureRowRender: (row: any) => row })
    const row = wrapper.find('tbody').element.firstElementChild!
    expect(row.className).toBe('vc-table-measure-row')
    expect(Array.from(row.children, el => el.textContent)).toEqual(['Name', 'Age'])
  })

  it('gives the element that scrolls to `internalRefs`', async () => {
    const body = shallowRef<HTMLElement>()
    const { wrapper, state } = render({ internalHooks: INTERNAL_HOOKS, internalRefs: { body }, scroll: { y: 20 } })
    expect(body.value).toBe(wrapper.find('.vc-table-body').element)
    state.scroll = undefined
    await nextTick()
    await nextTick()
    expect(body.value).toBe(wrapper.find('.vc-table-content').element)
  })

  it('shows merged cells on top of a virtual list, also of columns that change', async () => {
    const merged = { ...columns[0], width: 100, onCell: (_: any, index = 0) => ({ rowSpan: [2, 0][index] }) }
    const state = shallowReactive<Record<string, any>>({ columns: [columns[1]], data, scroll: { x: 100, y: 100 } })
    const wrapper = mount(() => h(VirtualTable as any, state))
    await nextTick()
    expect(wrapper.findAll('.vc-table-row-extra')).toHaveLength(0)
    state.columns = [merged, columns[1]]
    await nextTick()
    await nextTick()
    expect(wrapper.findAll('.vc-table-row-extra')).toHaveLength(1)
    expect(wrapper.find('.vc-table-row-extra .vc-table-cell').text()).toBe('A')
    state.columns = [columns[1]]
    await nextTick()
    await nextTick()
    expect(wrapper.findAll('.vc-table-row-extra')).toHaveLength(0)
  })
})
