// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick, ref } from 'vue'
import Table from '../src'

// Counts component re-renders (`updated` hooks) by component name, so the tests
// can assert that a single-record change only re-renders the row it touched.
function createUpdateCounter() {
  const counts: Record<string, number> = {}
  const mixin = {
    updated(this: any) {
      const name = this.$options.name
      if (name) {
        counts[name] = (counts[name] || 0) + 1
      }
    },
  }
  return {
    counts,
    mixin,
    reset: () => {
      Object.keys(counts).forEach(key => delete counts[key])
    },
  }
}

const COLUMN_COUNT = 4
const ROW_COUNT = 20

function makeColumns(extra: Record<string, any> = {}) {
  return Array.from({ length: COLUMN_COUNT }, (_, i) => ({
    title: `C${i}`,
    dataIndex: `c${i}`,
    key: `c${i}`,
    ...extra,
  }))
}

function makeData() {
  return Array.from({ length: ROW_COUNT }, (_, r) => {
    const record: Record<string, any> = { key: `${r}` }
    for (let c = 0; c < COLUMN_COUNT; c += 1) {
      record[`c${c}`] = `${r}-${c}`
    }
    return record
  })
}

function replaceRecord(data: Record<string, any>[], index: number) {
  const next = data.slice()
  next[index] = { ...data[index], c0: `${data[index].c0}-next` }
  return next
}

describe('table body re-render', () => {
  it('re-renders only the changed row when one record is replaced', async () => {
    const counter = createUpdateCounter()
    const data = makeData()
    const wrapper = mount(Table, {
      props: { columns: makeColumns(), data },
      global: { mixins: [counter.mixin] },
    })
    await nextTick()
    counter.reset()

    const nextData = replaceRecord(data, 3)
    await wrapper.setProps({ data: nextData })
    await nextTick()

    expect(wrapper.findAll('tbody tr')[3].text()).toContain('3-0-next')
    expect(counter.counts.TableBodyRow).toBe(1)
    expect(counter.counts.TableCell ?? 0).toBeLessThanOrEqual(COLUMN_COUNT)
  })

  it('does not re-render rows when a new data array keeps the same records', async () => {
    const counter = createUpdateCounter()
    const data = makeData()
    const wrapper = mount(Table, {
      props: { columns: makeColumns(), data },
      global: { mixins: [counter.mixin] },
    })
    await nextTick()
    counter.reset()

    await wrapper.setProps({ data: data.slice() })
    await nextTick()

    expect(counter.counts.TableBodyRow ?? 0).toBe(0)
    expect(counter.counts.TableCell ?? 0).toBe(0)
  })

  it('keeps rows memoized with a stable controlled `expandedRowKeys`', async () => {
    const counter = createUpdateCounter()
    const data = makeData()
    const expandedRowKeys = ['1']
    const expandedRowRender = (record: any) => h('div', `detail ${record.key}`)
    const wrapper = mount(Table, {
      props: {
        columns: makeColumns(),
        data,
        expandable: { expandedRowKeys, expandedRowRender },
      },
      global: { mixins: [counter.mixin] },
    })
    await nextTick()
    counter.reset()

    // `expandable` is a new object with the same keys array, as a parent re-render would pass.
    await wrapper.setProps({
      data: replaceRecord(data, 3),
      expandable: { expandedRowKeys, expandedRowRender },
    })
    await nextTick()

    expect(wrapper.find('.vc-table-expanded-row').text()).toContain('detail 1')
    expect(counter.counts.TableBodyRow).toBe(1)
  })

  it('still updates rows when controlled `expandedRowKeys` changes', async () => {
    const data = makeData()
    const expandedRowRender = (record: any) => h('div', `detail ${record.key}`)
    const wrapper = mount(Table, {
      props: {
        columns: makeColumns(),
        data,
        expandable: { expandedRowKeys: ['1'], expandedRowRender },
      },
    })
    await nextTick()
    expect(wrapper.findAll('.vc-table-expanded-row')).toHaveLength(1)

    await wrapper.setProps({ expandable: { expandedRowKeys: ['1', '2'], expandedRowRender } })
    await nextTick()
    const expanded = wrapper.findAll('.vc-table-expanded-row')
    expect(expanded).toHaveLength(2)
    expect(expanded[1].text()).toContain('detail 2')
  })

  it('expands rows when a reactive controlled keys array is mutated in place', async () => {
    const keys = ref<string[]>([])
    const expandedRowRender = (record: any) => h('div', `detail ${record.key}`)
    const wrapper = mount(Table, {
      props: {
        columns: makeColumns(),
        data: makeData(),
        expandable: { expandedRowKeys: keys.value, expandedRowRender },
      },
    })
    await nextTick()
    expect(wrapper.findAll('.vc-table-expanded-row')).toHaveLength(0)

    keys.value.push('1')
    await nextTick()
    expect(wrapper.findAll('.vc-table-expanded-row')).toHaveLength(1)

    keys.value.push('2')
    await nextTick()
    expect(wrapper.findAll('.vc-table-expanded-row')).toHaveLength(2)
  })

  it('does not re-render cells of untouched rows with a stable `onCell` result', async () => {
    const counter = createUpdateCounter()
    const cellProps = { 'data-cell': 'stable' }
    const data = makeData()
    const wrapper = mount(Table, {
      props: { columns: makeColumns({ onCell: () => cellProps }), data },
      global: { mixins: [counter.mixin] },
    })
    await nextTick()
    counter.reset()

    await wrapper.setProps({ data: replaceRecord(data, 3) })
    await nextTick()

    expect(wrapper.find('tbody td').attributes('data-cell')).toBe('stable')
    expect(counter.counts.TableBodyRow).toBe(1)
    expect(counter.counts.TableCell ?? 0).toBeLessThanOrEqual(COLUMN_COUNT)
    expect(cellProps).toEqual({ 'data-cell': 'stable' })
  })

  it('skips cell updates when `onCell` returns fresh but equal objects', async () => {
    const counter = createUpdateCounter()
    const wrapper = mount(Table, {
      props: {
        columns: makeColumns({ onCell: () => ({ 'data-cell': 'same' }) }),
        data: makeData(),
        rowClassName: () => 'a',
      },
      global: { mixins: [counter.mixin] },
    })
    await nextTick()
    counter.reset()

    // Re-renders every row, but no cell receives a changed prop.
    await wrapper.setProps({ rowClassName: () => 'b' })
    await nextTick()

    expect(wrapper.find('tbody tr').classes()).toContain('b')
    expect(counter.counts.TableBodyRow).toBe(ROW_COUNT)
    expect(counter.counts.TableCell ?? 0).toBe(0)
  })

  it('updates cells when `onCell` returns the same object with mutated values', async () => {
    const cellProps: Record<string, any> = { 'data-cell': 'a' }
    const wrapper = mount(Table, {
      props: {
        columns: makeColumns({ onCell: () => cellProps }),
        data: makeData(),
        rowClassName: () => 'a',
      },
    })
    await nextTick()
    expect(wrapper.find('tbody td').attributes('data-cell')).toBe('a')

    cellProps['data-cell'] = 'b'
    await wrapper.setProps({ rowClassName: () => 'b' })
    await nextTick()

    expect(wrapper.find('tbody td').attributes('data-cell')).toBe('b')
    expect(cellProps).toEqual({ 'data-cell': 'b' })
  })
})
