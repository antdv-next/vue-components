// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick, reactive, shallowRef } from 'vue'
import Table from '../src'

// Plain records (e.g. `shallowRef` data) edited in place before the data array is replaced:
// Vue can't see the edit, so a row that depends on its record outside the cells must still
// update when the data is replaced.

/** Vapor components have no `updated` hook to count their updates with. */
const isVapor = !!(Table as any).__vapor

const columns = [{ title: 'Name', dataIndex: 'name', key: 'name' }]

function setup(records: Record<string, any>[], props: Record<string, any> = {}) {
  const data = shallowRef(records)
  const updates: Record<string, number> = {}
  const wrapper = mount(() => h(Table, { columns, data: data.value, ...props } as any), {
    global: {
      mixins: [{
        updated(this: any) {
          const name = this.$options.name
          if (name) {
            updates[name] = (updates[name] || 0) + 1
          }
        },
      }],
    },
  })
  const replaceData = async () => {
    Object.keys(updates).forEach(key => delete updates[key])
    data.value = [...data.value]
    await nextTick()
  }
  return { wrapper, updates, replaceData }
}

function expandIcons(wrapper: any) {
  return wrapper.findAll('.vc-table-row-expand-icon:not(.vc-table-row-spaced)').length
}

describe('table rows of plain records edited in place', () => {
  it('shows the expand icon of a row that was given children', async () => {
    const records: Record<string, any>[] = [
      { key: '1', name: 'a' },
      { key: '2', name: 'b', children: [{ key: '2-1', name: 'b1' }] },
    ]
    const { wrapper, replaceData } = setup(records)
    expect(expandIcons(wrapper)).toBe(1)

    records[0].children = [{ key: '1-1', name: 'a1' }]
    await replaceData()
    expect(expandIcons(wrapper)).toBe(2)

    // And when they are taken away again
    delete records[0].children
    await replaceData()
    expect(expandIcons(wrapper)).toBe(1)
  })

  // Vapor would have to create the content anew, with any state in it, so it only follows reactive records
  it.skipIf(isVapor)('updates the content of an expanded row', async () => {
    const records: Record<string, any>[] = [{ key: '1', name: 'a' }, { key: '2', name: 'b' }]
    const { wrapper, replaceData } = setup(records, {
      expandable: {
        defaultExpandAllRows: true,
        expandedRowRender: (record: any) => h('span', { class: 'detail' }, record.name),
      },
    })
    expect(wrapper.findAll('.detail').map(node => node.text())).toEqual(['a', 'b'])

    records[0].name = 'changed'
    await replaceData()
    expect(wrapper.findAll('.detail').map(node => node.text())).toEqual(['changed', 'b'])
  })

  it('evaluates `rowExpandable` again', async () => {
    const records: Record<string, any>[] = [{ key: '1', name: 'a' }, { key: '2', name: 'b' }]
    const { wrapper, replaceData } = setup(records, {
      expandable: {
        rowExpandable: (record: any) => !record.locked,
        expandedRowRender: (record: any) => record.name,
      },
    })
    expect(expandIcons(wrapper)).toBe(2)

    records[0].locked = true
    await replaceData()
    expect(expandIcons(wrapper)).toBe(1)
  })

  it('updates the class from `expandedRowClassName`', async () => {
    const records: Record<string, any>[] = [{ key: '1', name: 'a' }]
    const { wrapper, replaceData } = setup(records, {
      expandable: {
        defaultExpandAllRows: true,
        expandedRowRender: (record: any) => record.name,
        expandedRowClassName: (record: any) => `state-${record.state ?? 'none'}`,
      },
    })
    expect(wrapper.find('.vc-table-expanded-row').classes()).toContain('state-none')

    records[0].state = 'done'
    await replaceData()
    expect(wrapper.find('.vc-table-expanded-row').classes()).toContain('state-done')
  })

  it('re-renders only the rows that changed or show expanded content', async () => {
    const records = Array.from({ length: 20 }, (_, i) => ({ key: `${i}`, name: `n${i}` }))
    const { updates, replaceData } = setup(records, {
      expandable: {
        defaultExpandedRowKeys: ['3'],
        rowExpandable: (record: any) => !record.locked,
        expandedRowRender: (record: any) => record.name,
      },
    })

    await replaceData()
    // The expanded row renders its record, which can't be compared.
    if (!isVapor) {
      expect(updates.TableBodyRow).toBe(1)
    }
    // The expanded content, and the expand icons: `rowExpandable` runs again
    if (!isVapor) {
      expect(updates.TableCell).toBe(21)
    }

    ;(records[8] as any).locked = true
    await replaceData()
    if (!isVapor) {
      expect(updates.TableBodyRow).toBe(2)
      expect(updates.TableCell).toBe(21)
    }
  })

  it('does not re-render rows of reactive records that did not change', async () => {
    const records = reactive(Array.from({ length: 5 }, (_, i) => ({ key: `${i}`, name: `n${i}` })))
    const { wrapper, updates, replaceData } = setup(records, {
      expandable: {
        defaultExpandedRowKeys: ['3'],
        rowExpandable: (record: any) => !record.locked,
        expandedRowRender: (record: any) => h('span', { class: 'detail' }, record.name),
      },
    })

    await replaceData()
    if (!isVapor) {
      expect(updates.TableBodyRow ?? 0).toBe(0)
      expect(updates.TableCell ?? 0).toBe(0)
    }

    // Vue tracks the edit itself
    records[3].name = 'changed'
    await nextTick()
    expect(wrapper.find('.detail').text()).toBe('changed')
  })

  it('does not re-render collapsed rows of tree data when the same records come back', async () => {
    const records = Array.from({ length: 20 }, (_, i) => ({
      key: `${i}`,
      name: `n${i}`,
      children: [{ key: `${i}-0`, name: `c${i}` }],
    }))
    const { updates, replaceData } = setup(records)

    await replaceData()
    if (!isVapor) {
      expect(updates.TableBodyRow ?? 0).toBe(0)
    }
  })
})
