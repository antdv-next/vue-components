// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Table, { VirtualTable } from '../src'
import { INTERNAL_HOOKS } from '../src/constant'

vi.mock('@v-c/virtual-list', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      name: 'VirtualList',
      inheritAttrs: false,
      props: ['data'] as any,
      setup(props, { slots, expose }) {
        expose({
          scrollTo: vi.fn(),
          getScrollInfo: () => ({ x: 0, y: 0 }),
          nativeElement: document.createElement('div'),
        })
        return () =>
          h('div', { class: 'mock-virtual-list' }, (props.data || []).map((item: any, index: number) =>
            slots.default?.({ item, index, style: {} })))
      },
    }),
  }
})

// ref: react-component/table#1530
describe('table expand all with nested rows', () => {
  const nameColumn = { title: 'Name', dataIndex: 'name', key: 'name' }
  const ageColumn = { title: 'Age', dataIndex: 'age', key: 'age' }
  const addressColumn = { title: 'Address', dataIndex: 'address', key: 'address' }

  const nestData = [
    {
      key: 0,
      name: 'Lucy',
      age: 27,
      children: [
        { key: 2, name: 'Jim', age: 1, children: [{ key: 4, name: 'Tom', age: 2 }] },
        { key: 3, name: 'Lily', age: 3 },
      ],
    },
    { key: 1, name: 'Jack', age: 28 },
  ]

  const ExpandIcon = (props: any) => h('button', {
    'class': `expand-${props.type}-icon`,
    'data-record-key': props.record?.key,
    'data-expanded': String(props.expanded),
    'disabled': !props.expandable,
    'onClick': props.onClick,
  })

  function mountTable(props: Record<string, any> = {}) {
    return mount(Table, {
      props: { columns: [nameColumn, ageColumn], data: nestData, ...props } as any,
    })
  }

  const rowCount = (wrapper: any) => wrapper.findAll('tbody tr.vc-table-row').length

  it('renders an accessible control in the header of the icon column when enabled', async () => {
    const wrapper = mountTable()
    expect(wrapper.find('thead .vc-table-row-expand-icon').exists()).toBe(false)

    await wrapper.setProps({ expandable: { showExpandAll: true } } as any)

    const [nameCell, ageCell] = wrapper.findAll('thead th')
    const icon = nameCell.get('button.vc-table-row-expand-icon')
    expect(nameCell.classes()).toContain('vc-table-cell-with-append')
    expect(nameCell.element.firstElementChild).toBe(icon.element)
    expect(nameCell.text()).toBe('Name')
    expect(ageCell.find('.vc-table-row-expand-icon').exists()).toBe(false)
    expect(wrapper.find('.vc-table-row-expand-icon-cell').exists()).toBe(false)
    expect(icon.attributes('aria-expanded')).toBe('false')
    expect(icon.attributes('aria-label')).toBe('Expand all rows')

    await icon.trigger('click')
    expect(icon.attributes('aria-expanded')).toBe('true')
    expect(icon.attributes('aria-label')).toBe('Collapse all rows')
    wrapper.unmount()
  })

  it('expands and collapses the nested rows of every level', async () => {
    const onExpand = vi.fn()
    const onExpandAll = vi.fn()
    const onExpandedRowsChange = vi.fn()
    const wrapper = mountTable({
      components: { ExpandIcon },
      expandable: { showExpandAll: true, onExpand, onExpandAll, onExpandedRowsChange },
    })

    const icon = wrapper.get('.expand-all-icon')
    expect(icon.attributes('data-record-key')).toBeUndefined()
    expect(rowCount(wrapper)).toBe(2)

    await icon.trigger('click')
    expect(icon.attributes('data-expanded')).toBe('true')
    expect(rowCount(wrapper)).toBe(5)
    expect(onExpandAll).toHaveBeenLastCalledWith(true)
    expect(onExpandedRowsChange).toHaveBeenLastCalledWith([0, 2])

    await icon.trigger('click')
    expect(icon.attributes('data-expanded')).toBe('false')
    expect(rowCount(wrapper)).toBe(2)
    expect(onExpandAll).toHaveBeenLastCalledWith(false)
    expect(onExpandedRowsChange).toHaveBeenLastCalledWith([])
    expect(onExpand).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('stays collapsed until every level is expanded', async () => {
    const wrapper = mountTable({ components: { ExpandIcon }, expandable: { showExpandAll: true } })
    const icon = wrapper.get('.expand-all-icon')

    await wrapper.get('.expand-row-icon[data-record-key="0"]').trigger('click')
    expect(rowCount(wrapper)).toBe(4)
    expect(icon.attributes('data-expanded')).toBe('false')

    await icon.trigger('click')
    expect(rowCount(wrapper)).toBe(5)
    expect(icon.attributes('data-expanded')).toBe('true')

    await wrapper.get('.expand-row-icon[data-record-key="2"]').trigger('click')
    expect(icon.attributes('data-expanded')).toBe('false')
    wrapper.unmount()
  })

  it('preserves unrelated keys with controlled expandedRowKeys', async () => {
    const onExpandedRowsChange = vi.fn()
    const getExpandable = (expandedRowKeys: number[]) => ({
      showExpandAll: true,
      onExpandedRowsChange,
      expandedRowKeys,
    })
    const wrapper = mountTable({ components: { ExpandIcon }, expandable: getExpandable([10]) })
    const icon = wrapper.get('.expand-all-icon')

    await icon.trigger('click')
    expect(onExpandedRowsChange).toHaveBeenLastCalledWith([10, 0, 2])
    expect(icon.attributes('data-expanded')).toBe('false')
    expect(rowCount(wrapper)).toBe(2)

    await wrapper.setProps({ expandable: getExpandable([10, 0, 2]) } as any)
    expect(icon.attributes('data-expanded')).toBe('true')
    expect(rowCount(wrapper)).toBe(5)

    await icon.trigger('click')
    expect(onExpandedRowsChange).toHaveBeenLastCalledWith([10])
    wrapper.unmount()
  })

  it('supports childrenColumnName', async () => {
    const onExpandedRowsChange = vi.fn()
    const wrapper = mountTable({
      data: [
        { key: 0, name: 'Lucy', list: [{ key: 2, name: 'Jim', list: [{ key: 3, name: 'Tom' }] }] },
        // `children` is not the children column here
        { key: 1, name: 'Jack', children: [{ key: 4, name: 'Lily' }] },
      ],
      components: { ExpandIcon },
      expandable: { showExpandAll: true, childrenColumnName: 'list', onExpandedRowsChange },
    })

    await wrapper.get('.expand-all-icon').trigger('click')
    expect(onExpandedRowsChange).toHaveBeenLastCalledWith([0, 2])
    expect(rowCount(wrapper)).toBe(4)
    wrapper.unmount()
  })

  it('expands the same rows as the row icons', async () => {
    const onExpandedRowsChange = vi.fn()
    const wrapper = mountTable({
      data: [
        { key: 0, name: 'a', children: [{ key: 6, name: 'aa' }] },
        { key: 1, name: 'b' },
        { key: 2, name: 'c', children: null },
        { key: 3, name: 'd', children: [] },
        { key: 4, name: 'e', children: undefined },
        { key: 5, name: 'f', children: false },
        { key: 7, name: 'g', children: 1 },
      ],
      components: { ExpandIcon },
      expandable: { showExpandAll: true, onExpandedRowsChange },
    })

    const expandableKeys = wrapper.findAll('.expand-row-icon')
      .filter(icon => icon.attributes('disabled') === undefined)
      .map(icon => Number(icon.attributes('data-record-key')))
    expect(expandableKeys).toEqual([0, 3, 7])

    await wrapper.get('.expand-all-icon').trigger('click')
    expect(onExpandedRowsChange).toHaveBeenLastCalledWith(expandableKeys)
    expect(wrapper.get('.expand-all-icon').attributes('data-expanded')).toBe('true')
    wrapper.unmount()
  })

  it('does not render the control without nested rows', () => {
    const wrapper = mountTable({
      data: [{ key: 0, name: 'Lucy' }],
      expandable: { showExpandAll: true },
    })
    expect(wrapper.find('thead .vc-table-row-expand-icon').exists()).toBe(false)
    expect(wrapper.find('.vc-table-cell-with-append').exists()).toBe(false)
    wrapper.unmount()
  })

  it('renders a spaced icon when no nested row is expandable', async () => {
    const onExpandAll = vi.fn()
    const wrapper = mountTable({
      data: [{ key: 0, name: 'Lucy' }],
      internalHooks: INTERNAL_HOOKS,
      expandable: { __PARENT_RENDER_ICON__: true, showExpandAll: true, onExpandAll },
    })

    const icon = wrapper.get('thead .vc-table-row-expand-icon')
    expect(icon.classes()).toContain('vc-table-row-spaced')
    await icon.trigger('click')
    expect(onExpandAll).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('follows the column of the row icons', async () => {
    const wrapper = mountTable({
      components: { ExpandIcon },
      expandable: { showExpandAll: true, expandIconColumnIndex: 1 },
    })

    const [nameCell, ageCell] = wrapper.findAll('thead th')
    expect(nameCell.find('.expand-all-icon').exists()).toBe(false)
    expect(ageCell.find('.expand-all-icon').exists()).toBe(true)
    expect(wrapper.find('tbody td:nth-child(2) .expand-row-icon').exists()).toBe(true)

    // Row icons are hidden
    await wrapper.setProps({ expandable: { showExpandAll: true, showExpandColumn: false } } as any)
    expect(wrapper.find('.expand-row-icon').exists()).toBe(false)
    expect(wrapper.find('.expand-all-icon').exists()).toBe(false)
    wrapper.unmount()
  })

  it('renders the control in the leaf header of grouped columns', () => {
    const wrapper = mountTable({
      columns: [
        { title: 'Group', key: 'group', children: [nameColumn, ageColumn] },
        addressColumn,
      ],
      components: { ExpandIcon },
      expandable: { showExpandAll: true },
    })

    expect(wrapper.findAll('.expand-all-icon')).toHaveLength(1)
    const headerRows = wrapper.findAll('thead tr')
    expect(headerRows[0].find('.expand-all-icon').exists()).toBe(false)
    expect(headerRows[1].findAll('th')[0].find('.expand-all-icon').exists()).toBe(true)
    wrapper.unmount()
  })

  const spanByColumn = (colSpan: number) => ({ colSpan })
  const spanByHeaderCell = (colSpan: number) => ({ onHeaderCell: () => ({ colSpan }) })

  it.each([
    ['colSpan', 1, spanByColumn, true],
    ['colSpan of the next column', 0, spanByColumn, false],
    ['onHeaderCell', 1, spanByHeaderCell, true],
    ['onHeaderCell of the next column', 0, spanByHeaderCell, false],
  ])('renders the control in the header merged by %s', (_, expandIconColumnIndex, span, userFirst) => {
    const userColumn = { ...nameColumn, title: 'User', ...span(2) }
    const hiddenColumn = { ...ageColumn, title: 'Hidden', ...span(0) }
    const wrapper = mountTable({
      columns: [
        ...(userFirst ? [userColumn, hiddenColumn] : [hiddenColumn, userColumn]),
        addressColumn,
      ],
      components: { ExpandIcon },
      expandable: { showExpandAll: true, expandIconColumnIndex },
    })

    const headerCells = wrapper.findAll('thead th')
    expect(headerCells.map(cell => cell.text())).toEqual(['User', 'Address'])
    expect(headerCells[0].find('.expand-all-icon').exists()).toBe(true)
    expect(headerCells[1].find('.expand-all-icon').exists()).toBe(false)
    wrapper.unmount()
  })

  it('renders the control after a column with an undefined colSpan', () => {
    const wrapper = mountTable({
      columns: [{ ...nameColumn, colSpan: undefined }, ageColumn],
      components: { ExpandIcon },
      expandable: { showExpandAll: true, expandIconColumnIndex: 1 },
    })
    expect(wrapper.findAll('thead th')[1].find('.expand-all-icon').exists()).toBe(true)
    wrapper.unmount()
  })

  it('renders the control in a merged leaf header after a standalone column', async () => {
    const wrapper = mountTable({
      columns: [
        addressColumn,
        {
          title: 'Group',
          key: 'group',
          children: [
            { ...nameColumn, ...spanByHeaderCell(0) },
            { ...ageColumn, ...spanByHeaderCell(2) },
          ],
        },
      ],
      expandable: { showExpandAll: true, expandIconColumnIndex: 1 },
    })

    const icons = wrapper.findAll('thead .vc-table-row-expand-icon')
    expect(icons).toHaveLength(1)
    expect(icons[0].element.closest('th')?.textContent).toBe('Age')
    await icons[0].trigger('click')
    expect(rowCount(wrapper)).toBe(5)
    await icons[0].trigger('click')
    expect(rowCount(wrapper)).toBe(2)
    wrapper.unmount()
  })

  it('renders a single control with a fixed header', async () => {
    const wrapper = mountTable({
      scroll: { y: 100 },
      components: { ExpandIcon },
      expandable: { showExpandAll: true },
    })
    await nextTick()

    const icons = wrapper.findAll('.expand-all-icon')
    expect(icons).toHaveLength(1)
    expect(icons[0].element.closest('.vc-table-header')).toBeTruthy()
    await icons[0].trigger('click')
    expect(rowCount(wrapper)).toBe(5)
    wrapper.unmount()
  })

  it('keeps the resize handle next to the control', () => {
    const wrapper = mountTable({
      columns: [{ ...nameColumn, width: 100, resizable: true }, ageColumn],
      expandable: { showExpandAll: true },
    })
    const nameCell = wrapper.findAll('thead th')[0]
    expect(nameCell.find('.vc-table-row-expand-icon').exists()).toBe(true)
    expect(nameCell.find('.vc-table-resize-handle').exists()).toBe(true)
    wrapper.unmount()
  })

  it('updates the control when ExpandIcon or the data changes', async () => {
    const wrapper = mountTable({ expandable: { showExpandAll: true, defaultExpandedRowKeys: [0, 2] } })
    expect(wrapper.get('thead button').attributes('aria-expanded')).toBe('true')

    await wrapper.setProps({
      data: [...nestData, { key: 7, name: 'Rose', children: [{ key: 8, name: 'Ann' }] }],
    } as any)
    expect(wrapper.get('thead button').attributes('aria-expanded')).toBe('false')

    await wrapper.setProps({ components: { ExpandIcon } } as any)
    expect(wrapper.find('thead .expand-all-icon').exists()).toBe(true)
    wrapper.unmount()
  })

  it('expands all tree rows of a virtual table', async () => {
    const wrapper = mount(VirtualTable, {
      props: {
        columns: [{ ...nameColumn, width: 100 }, { ...ageColumn, width: 100 }],
        data: nestData,
        scroll: { x: 200, y: 120 },
        listItemHeight: 20,
        expandable: { showExpandAll: true },
      } as any,
    })
    await nextTick()

    const icon = wrapper.get('thead th .vc-table-row-expand-icon')
    expect(icon.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('[data-row-key="4"]').exists()).toBe(false)

    await icon.trigger('click')
    expect(icon.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('[data-row-key="4"]').exists()).toBe(true)
    wrapper.unmount()
  })
})
