// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import Table from '../src'

/** Vapor components have no `updated` hook to count their updates with. */
const isVapor = !!(Table as any).__vapor

const columns = ['a', 'b', 'c'].map(name => ({ title: name, dataIndex: name, key: name }))
const data = Array.from({ length: 5 }, (_, key) => ({ key, a: 'a', b: 'b', c: 'c' }))

describe('hover while moving between the cells of a row', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function mountTable(props: Record<string, any> = {}) {
    let cellUpdates = 0
    const wrapper = mount(Table as any, {
      props: { columns, data, ...props },
      global: {
        mixins: [{
          updated(this: any) {
            if (this.$options.name === 'TableCell') {
              cellUpdates += 1
            }
          },
        }],
      },
    })
    const cell = (row: number, col: number) => wrapper.findAll('tbody tr')[row]!.findAll('td')[col]!.element
    return {
      wrapper,
      cell,
      // Vue flushes between the two listeners, as in a browser
      move: async (from: Element | null, to: Element | null) => {
        from?.dispatchEvent(new MouseEvent('mouseleave', { relatedTarget: to }))
        await nextTick()
        to?.dispatchEvent(new MouseEvent('mouseenter', { relatedTarget: from }))
        await nextTick()
      },
      takeUpdates: () => {
        const count = cellUpdates
        cellUpdates = 0
        return count
      },
      hoveredRows: () => wrapper.findAll('tbody tr')
        .map((tr, index) => tr.find('.vc-table-cell-row-hover').exists() ? index : -1)
        .filter(index => index >= 0),
    }
  }

  it('does not re-render the row', async () => {
    const { wrapper, cell, move, takeUpdates, hoveredRows } = mountTable()

    await move(null, cell(1, 0))
    expect(hoveredRows()).toEqual([1])
    if (!isVapor) {
      expect(takeUpdates()).toBe(3)
    }

    await move(cell(1, 0), cell(1, 1))
    await move(cell(1, 1), cell(1, 2))
    vi.runAllTimers()
    await nextTick()
    expect(hoveredRows()).toEqual([1])
    if (!isVapor) {
      expect(takeUpdates()).toBe(0)
    }

    await move(cell(1, 2), cell(2, 2))
    expect(hoveredRows()).toEqual([2])

    await move(cell(2, 2), null)
    expect(hoveredRows()).toEqual([])

    wrapper.unmount()
  })

  it('narrows the range when moving from a `rowSpan` cell to its neighbour', async () => {
    const { wrapper, cell, move, hoveredRows } = mountTable({
      columns: [
        { ...columns[0], onCell: (_: any, index: number) => ({ rowSpan: index === 0 ? 2 : index === 1 ? 0 : 1 }) },
        ...columns.slice(1),
      ],
    })

    await move(null, cell(0, 0))
    expect(hoveredRows()).toEqual([0, 1])
    await move(cell(0, 0), cell(0, 1))
    expect(hoveredRows()).toEqual([0])

    wrapper.unmount()
  })

  it('still ends when the pointer moves to something in the row that is not a cell of the table', async () => {
    const Row = defineComponent({
      setup: (_, { slots }) => () => h('tr', [slots.default?.(), h('td', { class: 'extra' })]),
    })
    const { wrapper, cell, move, hoveredRows } = mountTable({ components: { body: { row: Row } } })

    await move(null, cell(1, 2))
    expect(hoveredRows()).toEqual([1])

    await move(cell(1, 2), wrapper.findAll('.extra')[1]!.element)
    vi.runAllTimers()
    await nextTick()
    expect(hoveredRows()).toEqual([])

    wrapper.unmount()
  })

  it('calls the handlers of `onCell` for every cell', async () => {
    const calls: string[] = []
    const { wrapper, cell, move } = mountTable({
      columns: columns.map(column => ({
        ...column,
        onCell: () => ({
          onMouseEnter: () => calls.push(`enter ${column.key}`),
          onMouseLeave: () => calls.push(`leave ${column.key}`),
        }),
      })),
    })

    await move(null, cell(1, 0))
    await move(cell(1, 0), cell(1, 1))
    expect(calls).toEqual(['enter a', 'leave a', 'enter b'])

    wrapper.unmount()
  })
})
