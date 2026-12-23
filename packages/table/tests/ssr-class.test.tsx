// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Table, { VirtualTable } from '../src'

const data = [{ key: 'a', name: 'A' }, { key: 'b', name: 'B' }]
const legacyCell = () => ({ children: 'legacy', props: { className: 'legacy-cell' } })

const props = {
  data,
  expandable: { expandedRowRender: () => 'expanded', defaultExpandAllRows: true },
  rowClassName: (record: any) => `row-${record.key}`,
  onRow: () => ({ className: 'on-row', title: 'row' }),
  onHeaderRow: () => ({ className: 'on-header-row' }),
  columns: [
    {
      dataIndex: 'name',
      title: 'Name',
      width: 100,
      onCell: () => ({ className: 'on-cell', title: 'cell' }),
      onHeaderCell: () => ({ className: 'on-header-cell' }),
    },
    { key: 'legacy', title: 'Legacy', width: 100, render: legacyCell },
  ],
}

const CustomRow = defineComponent({
  setup: (_, { slots }) => () => <tr>{slots.default?.()}</tr>,
})

function getClasses(root: Element) {
  return Array.from(root.querySelectorAll('tr, th, td, .vc-table-row, .vc-table-cell'), el => el.className)
}

// There is no server renderer for Vapor components
describe.skipIf(!!(Table as any).__vapor)('table classes on the server', () => {
  it.each<[string, any, any]>([
    ['table', Table, props],
    ['virtual table', VirtualTable, { ...props, scroll: { x: 200, y: 200 }, listItemHeight: 20 }],
    ['table with a custom row', Table, { ...props, components: { body: { row: CustomRow } } }],
  ])('match the client for a %s', async (_, Component, tableProps) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const render = () => h(Component, tableProps)
    const html = await renderToString(createSSRApp(render))
    // The browser drops every `class` attribute after the first one
    expect(html.match(/<[^>]* class="[^>]* class="[^>]*>/g)).toBeNull()

    const server = document.createElement('div')
    server.innerHTML = html
    const client = mount(render)
    expect(getClasses(server)).toEqual(getClasses(client.element.parentElement!))

    for (const root of [server, client.element]) {
      expect(root.querySelectorAll('.vc-table-row.row-a.on-row[title="row"]')).toHaveLength(1)
      expect(root.querySelectorAll('.vc-table-row.row-b.on-row[title="row"]')).toHaveLength(1)
      expect(root.querySelectorAll('.vc-table-cell.on-cell[title="cell"]')).toHaveLength(2)
      expect(root.querySelectorAll('.vc-table-cell.legacy-cell')).toHaveLength(2)
      if (Component === Table) {
        expect(root.querySelectorAll('tr.on-header-row')).toHaveLength(1)
      }
      expect(root.querySelectorAll('th.vc-table-cell.on-header-cell')).toHaveLength(1)
    }
    client.unmount()
    error.mockRestore()
  })
})
