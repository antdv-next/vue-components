// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import Table, { Summary, SummaryCell, SummaryRow } from '../src'

/** Vapor components have no `updated` hook to count their updates with. */
const isVapor = !!(Table as any).__vapor

const ROW_COUNT = 20
const SCROLL_WIDTH = 1000
const CLIENT_WIDTH = 400

function makeColumns(leftFixed = 1) {
  return Array.from({ length: 6 }, (_, i) => ({
    title: `C${i}`,
    dataIndex: `c${i}`,
    key: `c${i}`,
    width: 200,
    fixed: i < leftFixed ? 'start' : i === 5 ? 'end' : undefined,
  }))
}

const data = Array.from({ length: ROW_COUNT }, (_, r) => ({ key: r, c0: `r${r}` }))

function mountTable() {
  let bodyCellUpdates = 0
  const wrapper = mount(Table as any, {
    props: {
      columns: makeColumns(),
      data,
      scroll: { x: SCROLL_WIDTH },
      summary: () => h(Summary, () => h(SummaryRow, () =>
        Array.from({ length: 6 }, (_, index) => h(SummaryCell, { index, key: index }, () => index)))),
    },
    global: {
      mixins: [{
        updated(this: any) {
          if (this.$options.name === 'TableCell' && this.$props.rowType === 'body') {
            bodyCellUpdates += 1
          }
        },
      }],
    },
  })
  const container = wrapper.find('.vc-table-content')
  Object.defineProperties(container.element, {
    scrollWidth: { value: SCROLL_WIDTH },
    clientWidth: { value: CLIENT_WIDTH },
  })
  return {
    wrapper,
    scrollTo: async (left: number) => {
      container.element.scrollLeft = left
      await container.trigger('scroll')
      await nextTick()
    },
    takeUpdates: () => {
      const count = bodyCellUpdates
      bodyCellUpdates = 0
      return count
    },
    shadows: () => ['start', 'end'].map(side => wrapper.findAll(`.vc-table-cell-fix-${side}-shadow-show`).length),
  }
}

describe('fixed column shadow', () => {
  // Header, body and summary
  const FIXED_CELLS = ROW_COUNT + 2

  it('re-renders the fixed cells only when their shadow shows or hides', async () => {
    const { wrapper, scrollTo, takeUpdates, shadows } = mountTable()

    await scrollTo(0)
    expect(shadows()).toEqual([0, FIXED_CELLS])

    takeUpdates()
    await scrollTo(10)
    expect(shadows()).toEqual([FIXED_CELLS, FIXED_CELLS])
    if (!isVapor) {
      expect(takeUpdates()).toBe(ROW_COUNT)
    }

    for (let left = 20; left <= 200; left += 20) {
      await scrollTo(left)
    }
    expect(shadows()).toEqual([FIXED_CELLS, FIXED_CELLS])
    if (!isVapor) {
      expect(takeUpdates()).toBe(0)
    }

    await scrollTo(SCROLL_WIDTH - CLIENT_WIDTH)
    expect(shadows()).toEqual([FIXED_CELLS, 0])
    if (!isVapor) {
      expect(takeUpdates()).toBe(ROW_COUNT)
    }

    wrapper.unmount()
  })

  it('moves the shadow with the fixed columns', async () => {
    const { wrapper, scrollTo } = mountTable()
    const shadowColumns = () => wrapper.findAll('tbody tr[data-row-key="3"] td')
      .map((td, i) => td.classes().includes('vc-table-cell-fix-start-shadow-show') ? i : -1)
      .filter(i => i >= 0)

    await scrollTo(50)
    expect(shadowColumns()).toEqual([0])

    await wrapper.setProps({ columns: makeColumns(2) })
    expect(shadowColumns()).toEqual([1])

    await scrollTo(0)
    expect(shadowColumns()).toEqual([])

    await wrapper.setProps({ columns: makeColumns(0) })
    await scrollTo(50)
    expect(shadowColumns()).toEqual([])

    wrapper.unmount()
  })
})
