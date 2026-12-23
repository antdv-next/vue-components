// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick, ref } from 'vue'
import Table, { VirtualTable } from '../src'

/** Vapor components have no `renderTracked` hook. */
const isVapor = !!(Table as any).__vapor

const ROW_COUNT = 5

function makeColumns(count: number): any[] {
  return Array.from({ length: count }, (_, i) => ({ title: `C${i}`, dataIndex: `c${i}`, key: `c${i}`, width: 100 }))
}

function makeData() {
  return Array.from({ length: ROW_COUNT }, (_, r) => ({ key: r, c0: `${r}-0`, c1: `${r}-1` }))
}

/** How many different reactive values the first render of a body row reads. */
function countRowDependencies(columnCount: number) {
  const rows = new Map<any, Map<object, Set<unknown>>>()
  let count = 0
  const wrapper = mount(Table as any, {
    props: { columns: makeColumns(columnCount), data: makeData() },
    global: {
      mixins: [{
        renderTracked(this: any, { target, key }: { target: object, key: unknown }) {
          if (this.$options.name !== 'TableBodyRow') {
            return
          }
          const targets = rows.get(this) ?? new Map<object, Set<unknown>>()
          rows.set(this, targets)
          const keys = targets.get(target) ?? new Set()
          targets.set(target, keys)
          if (!keys.has(key)) {
            keys.add(key)
            count += 1
          }
        },
      }],
    },
  })
  wrapper.unmount()
  expect(rows.size).toBe(ROW_COUNT)
  return count / ROW_COUNT
}

describe('dependencies of a body row', () => {
  it.skipIf(isVapor)('does not subscribe to every field of every column', () => {
    const perColumn = (countRowDependencies(20) - countRowDependencies(10)) / 10
    // Just the `dataIndex` of `cellColumns`
    expect(perColumn).toBe(1)
  })

  it.each([
    ['Table', Table, { x: 200 }],
    ['VirtualTable', VirtualTable, { x: 200, y: 200 }],
  ])('unwraps the refs in a plain column of %s and follows them', async (_, Component, scroll) => {
    const className = ref('first')
    const align = ref('left')
    const showTitle = ref(false)
    const ellipsis = ref<any>(true)
    const columns = [
      { title: 'A', dataIndex: 'c0', key: 'c0', width: 100, className, align, ellipsis: { showTitle } },
      { title: 'B', dataIndex: 'c1', key: 'c1', width: 100, ellipsis },
    ]
    const wrapper = mount(Component as any, {
      props: { columns, data: makeData(), scroll, listItemHeight: 20 },
    })
    await nextTick()
    const cells = () => wrapper.findAll('[data-row-key="1"] .vc-table-cell')

    expect(cells()[0].classes()).toContain('first')
    expect(cells()[0].attributes('style')).toContain('text-align: left')
    expect(cells()[0].attributes('title')).toBeUndefined()
    expect(cells()[1].attributes('title')).toBe('1-1')

    className.value = 'second'
    align.value = 'right'
    showTitle.value = true
    ellipsis.value = false
    await nextTick()

    expect(cells()[0].classes()).toContain('second')
    expect(cells()[0].classes()).not.toContain('first')
    expect(cells()[0].attributes('style')).toContain('text-align: right')
    expect(cells()[0].attributes('title')).toBe('1-0')
    expect(cells()[1].classes()).not.toContain('vc-table-cell-ellipsis')
    expect(cells()[1].attributes('title')).toBeUndefined()

    wrapper.unmount()
  })

  it.each([
    ['Table', Table, { x: 200 }],
    ['VirtualTable', VirtualTable, { x: 200, y: 200 }],
  ])('follows reactive columns and records of %s changed in place', async (_, Component, scroll) => {
    const columns = ref(makeColumns(2))
    const data = ref(makeData())
    const wrapper = mount(Component as any, {
      props: { columns: columns.value, data: data.value, scroll, listItemHeight: 20 },
    })
    await nextTick()
    const cells = () => wrapper.findAll('[data-row-key="1"] .vc-table-cell')

    columns.value[0].className = 'marked'
    columns.value[0].ellipsis = { showTitle: false }
    data.value[1].c0 = 'changed'
    await nextTick()
    expect(cells()[0].classes()).toContain('marked')
    expect(cells()[0].text()).toBe('changed')
    expect(cells()[0].attributes('title')).toBeUndefined()

    columns.value[0].ellipsis.showTitle = true
    await nextTick()
    expect(cells()[0].attributes('title')).toBe('changed')

    columns.value.splice(0, 1)
    await nextTick()
    expect(cells().map(cell => cell.text())).toEqual(['1-1'])

    wrapper.unmount()
  })

  it.each([
    ['Table', Table, { x: 200 }],
    ['VirtualTable', VirtualTable, { x: 200, y: 200 }],
  ])('unwraps the refs in a `className` object of %s and follows them', async (_, Component, scroll) => {
    const active = ref(false)
    const columns = [
      { title: 'A', dataIndex: 'c0', key: 'c0', width: 100, className: { active } },
      { title: 'B', dataIndex: 'c1', key: 'c1', width: 100, className: ['b', { active }] },
    ]
    const wrapper = mount(() => h(Component as any, { columns, data: makeData(), scroll, listItemHeight: 20 }))
    await nextTick()
    const activeCells = () => wrapper.findAll('[data-row-key="1"] .vc-table-cell')
      .map(cell => cell.classes().includes('active'))

    expect(activeCells()).toEqual([false, false])
    active.value = true
    await nextTick()
    expect(activeCells()).toEqual([true, true])

    wrapper.unmount()
  })

  it('follows an `ellipsis` that `bodyCell` changes in place', async () => {
    let cellColumn: any
    const columns = [{ title: 'A', dataIndex: 'c0', key: 'c0', ellipsis: { showTitle: false } }]
    const bodyCell = ({ column }: any) => {
      cellColumn = column
    }
    const wrapper = mount(() => h(Table as any, { columns, data: makeData(), bodyCell }))
    const title = () => wrapper.find('[data-row-key="1"] .vc-table-cell').attributes('title')

    expect(title()).toBeUndefined()
    cellColumn.ellipsis.showTitle = true
    await nextTick()
    expect(title()).toBe('1-0')

    wrapper.unmount()
  })
})
