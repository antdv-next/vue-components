// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Table from '../src'

const data = [{ key: 1, a: 'a' }]

function mountTable(cellProps: Record<string, any>, props: Record<string, any> = {}) {
  return mount(Table as any, {
    props: {
      columns: [{ title: 'A', dataIndex: 'a', key: 'a', onCell: () => cellProps, onHeaderCell: () => cellProps }],
      data,
      ...props,
    },
  })
}

function hover(element: Element) {
  element.dispatchEvent(new MouseEvent('mouseenter'))
  element.dispatchEvent(new MouseEvent('mouseleave'))
}

describe('mouse handlers of table cells', () => {
  for (const [enter, leave] of [['onMouseenter', 'onMouseleave'], ['onMouseEnter', 'onMouseLeave']] as const) {
    for (const selector of ['tbody td', 'thead th']) {
      it(`calls \`${enter}\` and \`${leave}\` of \`${selector}\` once`, () => {
        const onEnter = vi.fn()
        const onLeave = vi.fn()
        const wrapper = mountTable({ [enter]: onEnter, [leave]: onLeave })
        hover(wrapper.get(selector).element)
        expect(onEnter).toHaveBeenCalledTimes(1)
        expect(onEnter.mock.calls[0]![0].type).toBe('mouseenter')
        expect(onLeave).toHaveBeenCalledTimes(1)
        wrapper.unmount()
      })

      it(`calls every \`${enter}\` and \`${leave}\` of an array of \`${selector}\` once`, () => {
        const handlers = [vi.fn(), vi.fn()]
        const wrapper = mountTable({ [enter]: handlers, [leave]: handlers })
        hover(wrapper.get(selector).element)
        handlers.forEach(handler => expect(handler.mock.calls.map(([event]) => event.type)).toEqual(['mouseenter', 'mouseleave']))
        wrapper.unmount()
      })
    }
  }

  it('calls both when a cell has both spellings', () => {
    const lower = vi.fn()
    const upper = vi.fn()
    const wrapper = mountTable({ onMouseenter: lower, onMouseEnter: upper })
    hover(wrapper.get('tbody td').element)
    expect(lower).toHaveBeenCalledTimes(1)
    expect(upper).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('calls the latest handler after an update', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const wrapper = mountTable({ onMouseenter: first })
    await wrapper.setProps({
      columns: [{ title: 'A', dataIndex: 'a', key: 'a', onCell: () => ({ onMouseenter: second }) }],
    })
    await nextTick()
    hover(wrapper.get('tbody td').element)
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('still highlights the row, and calls the handler without it', async () => {
    const onMouseenter = vi.fn()
    const wrapper = mountTable({ onMouseenter })
    wrapper.get('tbody td').element.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(wrapper.find('.vc-table-cell-row-hover').exists()).toBe(true)
    wrapper.unmount()

    onMouseenter.mockClear()
    const plain = mountTable({ onMouseenter }, { rowHoverable: false })
    hover(plain.get('tbody td').element)
    expect(onMouseenter).toHaveBeenCalledTimes(1)
    plain.unmount()
  })

  it('calls the handlers of rows and summary cells once', () => {
    const onRow = vi.fn()
    const onHeaderRow = vi.fn()
    const onSummary = vi.fn()
    const wrapper = mount(Table as any, {
      props: {
        columns: [{ title: 'A', dataIndex: 'a', key: 'a' }],
        data,
        onRow: () => ({ onMouseenter: onRow }),
        onHeaderRow: () => ({ onMouseenter: onHeaderRow }),
        summary: () => h((Table as any).Summary.Row, null, () => h((Table as any).Summary.Cell, { index: 0, onMouseenter: onSummary }, () => 'sum')),
      },
    })
    hover(wrapper.get('tbody tr').element)
    hover(wrapper.get('thead tr').element)
    hover(wrapper.get('tfoot td').element)
    expect([onRow, onHeaderRow, onSummary].map(handler => handler.mock.calls.length)).toEqual([1, 1, 1])
    wrapper.unmount()
  })
})
