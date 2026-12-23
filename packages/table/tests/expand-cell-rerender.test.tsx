// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick, reactive, shallowReactive, shallowRef } from 'vue'
import Table from '../src'

/** Vapor components have no `updated` hook to count their updates with. */
const isVapor = !!(Table as any).__vapor

const ROW_COUNT = 20
const columns = [{ title: 'Name', dataIndex: 'name', key: 'name' }]

function makeData() {
  return Array.from({ length: ROW_COUNT }, (_, key) => ({ key, name: `row ${key}`, locked: false }))
}

const expandedRowRender = (record: any) => h('div', `detail ${record.key}`)

function mountTable(expandable: Record<string, any>) {
  let bodyCellUpdates = 0
  const wrapper = mount(Table as any, {
    props: { columns, data: makeData(), expandable: { expandedRowRender, ...expandable } },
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
  const icons = () => wrapper.findAll('.vc-table-row-expand-icon')
  return {
    wrapper,
    icons,
    takeUpdates: () => {
      const count = bodyCellUpdates
      bodyCellUpdates = 0
      return count
    },
    expandedRows: () => icons()
      .map((icon, index) => icon.classes().includes('vc-table-row-expanded') ? index : -1)
      .filter(index => index >= 0),
  }
}

describe('expand cells', () => {
  it('re-renders only the cell of the toggled row', async () => {
    const { wrapper, icons, takeUpdates, expandedRows } = mountTable({ defaultExpandedRowKeys: [1] })
    await nextTick()
    expect(expandedRows()).toEqual([1])
    takeUpdates()

    await icons()[3]!.trigger('click')
    expect(expandedRows()).toEqual([1, 3])
    expect(wrapper.findAll('.vc-table-expanded-row')).toHaveLength(2)
    if (!isVapor) {
      expect(takeUpdates()).toBe(1)
    }

    await icons()[1]!.trigger('click')
    expect(expandedRows()).toEqual([3])
    if (!isVapor) {
      expect(takeUpdates()).toBe(1)
    }

    wrapper.unmount()
  })

  it('follows controlled keys, also when they are changed in place', async () => {
    const { wrapper, expandedRows } = mountTable({ expandedRowKeys: [1, 2] })
    expect(expandedRows()).toEqual([1, 2])

    await wrapper.setProps({ expandable: { expandedRowRender, expandedRowKeys: [2, 5] } })
    expect(expandedRows()).toEqual([2, 5])

    const keys = reactive([7])
    await wrapper.setProps({ expandable: { expandedRowRender, expandedRowKeys: keys } })
    expect(expandedRows()).toEqual([7])

    keys.push(8)
    await nextTick()
    expect(expandedRows()).toEqual([7, 8])

    keys.length = 0
    await nextTick()
    expect(expandedRows()).toEqual([])

    wrapper.unmount()
  })

  it('shows the expanded rows when `expandedRowRender` is added later', async () => {
    const { wrapper, expandedRows } = mountTable({ expandedRowRender: undefined, defaultExpandedRowKeys: [2] })
    expect(expandedRows()).toEqual([])

    await wrapper.setProps({ expandable: { expandedRowRender } })
    expect(expandedRows()).toEqual([2])

    wrapper.unmount()
  })

  it('evaluates `rowExpandable` again for plain records changed while a row is toggled', async () => {
    const data = makeData()
    const expandable = {
      expandedRowRender,
      rowExpandable: (record: any) => !record.locked,
      onExpand: (_: boolean, record: any) => {
        data.forEach((item) => {
          item.locked = item !== record
        })
      },
    }
    // `mount` would make the records reactive if they were passed as props
    const wrapper = mount(() => h(Table as any, { columns, data, expandable }))
    const locked = () => wrapper.findAll('.vc-table-row-spaced').length

    expect(locked()).toBe(0)
    await wrapper.findAll('.vc-table-row-expand-icon')[3]!.trigger('click')
    expect(locked()).toBe(ROW_COUNT - 1)

    wrapper.unmount()
  })

  // Vapor would have to create the icons anew, and the clicked one would lose the focus
  it.skipIf(isVapor).each([
    ['expandIcon', (render: any) => ({ expandable: { expandIcon: render } })],
    ['components.ExpandIcon', (render: any) => ({ components: { ExpandIcon: render } })],
  ])('renders a custom `%s` again for plain records changed while a row is toggled', async (_, getProps) => {
    const data = makeData()
    const { expandable, ...props } = getProps(({ record, onExpand, onClick }: any) => h('i', {
      class: record.locked ? 'icon locked' : 'icon',
      onClick: onClick ?? ((event: MouseEvent) => onExpand(record, event)),
    })) as any
    const mergedExpandable = {
      expandedRowRender,
      onExpand: (_: boolean, record: any) => {
        data.forEach((item) => {
          item.locked = item !== record
        })
      },
      ...expandable,
    }
    const wrapper = mount(() => h(Table as any, { columns, data, expandable: mergedExpandable, ...props }))
    const unlocked = () => wrapper.findAll('.icon')
      .map((icon, index) => icon.classes().includes('locked') ? -1 : index)
      .filter(index => index >= 0)

    await wrapper.findAll('.icon')[3]!.trigger('click')
    expect(unlocked()).toEqual([3])
    await wrapper.findAll('.icon')[5]!.trigger('click')
    expect(unlocked()).toEqual([5])

    wrapper.unmount()
  })

  it.for<[string, Record<string, any>]>([
    ['expandIcon', { expandIcon: ({ record }: any) => h('i', { class: 'flag' }, record.meta.flag) }],
    ['rowExpandable', { rowExpandable: (record: any) => !record.meta.flag }],
    ['bodyCell', {}],
  ])('runs `%s` again for all rows when the user changes the expanded keys', async ([name, extra], { skip }) => {
    skip(isVapor && name !== 'rowExpandable', 'Vapor would have to create the content anew')
    // Reactive records with a plain field
    const data = makeData().map(item => shallowReactive({ ...item, meta: { flag: '' } }))
    const keys = shallowRef([1])
    const bodyCell = ({ column, text, record }: any) =>
      column.title === undefined ? h('i', { class: 'flag' }, [text, record.meta.flag]) : text
    const wrapper = mount(() => h(Table as any, {
      columns,
      data,
      bodyCell: name === 'bodyCell' ? bodyCell : undefined,
      expandable: { expandedRowRender, expandedRowKeys: keys.value, ...extra },
    }))
    const flagged = () => name === 'rowExpandable'
      ? wrapper.findAll('.vc-table-row-spaced').length
      : wrapper.findAll('.flag').filter(item => item.text() === 'on').length

    expect(flagged()).toBe(0)
    data[5]!.meta.flag = 'on'
    keys.value = [2]
    await nextTick()
    expect(flagged()).toBe(1)

    wrapper.unmount()
  })
})
