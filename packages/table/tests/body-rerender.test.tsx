// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick, onBeforeUnmount, ref, shallowRef, triggerRef } from 'vue'
import Table, { VirtualTable } from '../src'
import { getCellProps } from '../src/Body/cellProps'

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

/** Vapor components have no `updated` hook to count their updates with. */
const isVapor = !!(Table as any).__vapor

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
    if (!isVapor) {
      expect(counter.counts.TableBodyRow).toBe(1)
      expect(counter.counts.TableCell ?? 0).toBeLessThanOrEqual(COLUMN_COUNT)
    }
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

    if (!isVapor) {
      expect(counter.counts.TableBodyRow ?? 0).toBe(0)
      expect(counter.counts.TableCell ?? 0).toBe(0)
    }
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
    if (!isVapor) {
      expect(counter.counts.TableBodyRow).toBe(1)
    }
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
    if (!isVapor) {
      expect(counter.counts.TableBodyRow).toBe(1)
      expect(counter.counts.TableCell ?? 0).toBeLessThanOrEqual(COLUMN_COUNT)
    }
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
    if (!isVapor) {
      expect(counter.counts.TableBodyRow).toBe(ROW_COUNT)
      expect(counter.counts.TableCell ?? 0).toBe(0)
    }
  })

  // Vapor only follows reactive objects, or a replaced record or `data`
  it.skipIf(isVapor)('updates cells when `onCell` returns the same object with mutated values', async () => {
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

  it('applies `onCell` values read from a plain record mutated before the data is replaced', async () => {
    const counter = createUpdateCounter()
    const data = makeData()
    const onCell = (record: any) => ({ 'data-name': record.c0, 'onClick': () => record })
    const wrapper = mount(Table, {
      props: { columns: makeColumns({ onCell }), data },
      global: { mixins: [counter.mixin] },
    })
    await nextTick()
    counter.reset()

    data[3].c0 = 'mutated'
    await wrapper.setProps({ data: data.slice() })
    await nextTick()

    const names = wrapper.findAll('tbody tr').map(row => row.find('td').attributes('data-name'))
    expect(names.slice(2, 5)).toEqual(['2-0', 'mutated', '4-0'])
    // The other rows' results only differ by a fresh handler, so they are left alone.
    if (!isVapor) {
      expect(counter.counts.TableBodyRow).toBe(1)
      expect(counter.counts.TableCell).toBe(COLUMN_COUNT)
    }

    // Not just the first time.
    data[4].c0 = 'mutated again'
    await wrapper.setProps({ data: data.slice() })
    await nextTick()
    expect(wrapper.findAll('tbody tr')[4].find('td').attributes('data-name')).toBe('mutated again')
  })

  it('calls the latest `onCell` handler after a plain record was mutated and the data replaced', async () => {
    const { counts, mixin } = createUpdateCounter()
    const calls: string[] = []
    const record: Record<string, any> = { key: 'a', name: 'a' }
    const data = shallowRef([record])
    const columns = [{ dataIndex: 'name', onCell: (item: any) => ({ onClick: item.handler }) }]
    const wrapper = mount(
      () => h(Table, { data: data.value, columns } as any),
      { global: { mixins: [mixin] } },
    )
    const clickWith = async (handler?: () => void) => {
      record.handler = handler
      data.value = [...data.value]
      await nextTick()
      await wrapper.find('tbody td').trigger('click')
    }

    await clickWith(() => calls.push('first'))
    const updates = counts.TableCell
    await clickWith(() => calls.push('second'))
    expect(calls).toEqual(['first', 'second'])
    // Swapping a handler doesn't need a render
    expect(counts.TableCell).toBe(updates)

    await clickWith(undefined)
    expect(calls).toEqual(['first', 'second'])
    await clickWith(() => calls.push('third'))
    expect(calls).toEqual(['first', 'second', 'third'])
  })

  it('tracks a reactive value that `onCell` reads only after the data was replaced', async () => {
    const active = ref(false)
    const record: Record<string, any> = { key: 'a', name: 'a' }
    const data = shallowRef([record])
    const columns = [{ dataIndex: 'name', onCell: (item: any) => ({ class: item.flag && active.value ? 'on' : 'off' }) }]
    const wrapper = mount(() => h(Table, { data: data.value, columns } as any))

    record.flag = true
    data.value = [...data.value]
    await nextTick()
    expect(wrapper.find('tbody td').classes()).toContain('off')

    active.value = true
    await nextTick()
    expect(wrapper.find('tbody td').classes()).toContain('on')
  })

  it('reports an error of `onCell` after the data was replaced and keeps updating', async () => {
    const errorHandler = vi.fn()
    const label = ref('before')
    const record: Record<string, any> = { key: 'a', name: 'a' }
    const data = shallowRef([record])
    const columns = [{
      dataIndex: 'name',
      onCell: (item: any) => {
        if (item.broken) {
          throw new Error('onCell')
        }
        return {}
      },
    }]
    const wrapper = mount(
      () => h('div', [h('i', label.value), h(Table, { data: data.value, columns } as any)]),
      { global: { config: { errorHandler } } },
    )

    record.broken = true
    data.value = [...data.value]
    await nextTick()
    expect(errorHandler).toHaveBeenCalled()

    record.broken = false
    label.value = 'after'
    await nextTick()
    expect(wrapper.find('i').text()).toBe('after')
  })

  it('keeps the handlers of a removed column while its cell unmounts', async () => {
    const saved: string[] = []
    const BodyCell = defineComponent({
      emits: ['save'],
      setup(_, { emit, slots }) {
        onBeforeUnmount(() => emit('save'))
        return () => h('td', slots.default?.())
      },
    })
    const gen = (name: string) => ({ dataIndex: name, key: name, onCell: () => ({ onSave: () => saved.push(name) }) })
    const columns = shallowRef(['a', 'b', 'c'].map(gen))
    mount(() => h(Table, {
      data: [{ key: 1 }],
      columns: columns.value,
      components: { body: { cell: BodyCell } },
    } as any))

    columns.value = columns.value.slice(1)
    await nextTick()
    expect(saved).toEqual(['a'])
  })

  it('applies a replaced function from `onCell` that is not an event handler', async () => {
    const record: Record<string, any> = { key: 'a', name: 'a', format: () => 'first' }
    const data = shallowRef([record])
    const BodyCell = (props: any) => h('td', props.format())
    BodyCell.props = ['format']
    const columns = [{ dataIndex: 'name', onCell: (item: any) => ({ format: item.format }) }]
    const wrapper = mount(() => h(Table, { data: data.value, columns, components: { body: { cell: BodyCell } } } as any))
    expect(wrapper.find('tbody td').text()).toBe('first')

    record.format = () => 'second'
    data.value = [...data.value]
    await nextTick()
    expect(wrapper.find('tbody td').text()).toBe('second')
  })

  it('applies a nested `style` / `class` from `onCell` that was mutated in place', async () => {
    const cell = shallowRef({ style: { color: 'red' }, class: ['a', { b: false }] as any[] })
    const wrapper = mount(Table, {
      props: {
        columns: makeColumns({ onCell: () => ({ style: cell.value.style, class: cell.value.class }) }),
        data: makeData(),
      },
    })
    await nextTick()
    const td = () => wrapper.find<HTMLTableCellElement>('tbody td')
    expect(td().element.style.color).toBe('red')
    expect(td().classes()).not.toContain('b')

    cell.value.style.color = 'green'
    triggerRef(cell)
    await nextTick()
    expect(td().element.style.color).toBe('green')

    cell.value.class[1].b = true
    triggerRef(cell)
    await nextTick()
    expect(td().classes()).toContain('b')
  })

  it('applies a fallback array in `onCell` `style` that was mutated in place', async () => {
    const style = shallowRef({ color: ['red', 'green'] })
    const columns = makeColumns({ onCell: () => ({ style: style.value }) })
    const data = makeData()
    const wrapper = mount(() => h(Table, { columns, data } as any))
    const color = () => wrapper.find<HTMLTableCellElement>('tbody td').element.style.color
    expect(color()).toBe('green')

    style.value.color[1] = 'blue'
    triggerRef(style)
    await nextTick()
    expect(color()).toBe('blue')
  })

  it('applies sparse arrays and inherited keys in `onCell` `class`', async () => {
    const list: string[] = []
    list[1] = 'b'
    const cls = shallowRef([list, Object.create({ base: true }, { own: { value: true, enumerable: true } })])
    const columns = makeColumns({ onCell: () => ({ class: cls.value }) })
    const data = makeData()
    const wrapper = mount(() => h(Table, { columns, data } as any))
    const classes = () => wrapper.find('tbody td').classes()
    expect(classes()).toEqual(expect.arrayContaining(['b', 'base', 'own']))

    list[0] = 'a'
    triggerRef(cls)
    await nextTick()
    expect(classes()).toEqual(expect.arrayContaining(['a', 'b']))
  })

  it('accepts circular values in a `class` object from `onCell`', async () => {
    const record: Record<string, any> = { key: 'a', c0: 'a' }
    record.self = record
    record.children = [record]
    const onCell = (item: any) => ({ class: { self: item.self, list: item.children, flag: item.flag } })
    const columns = makeColumns({ onCell })
    const expandable = { childrenColumnName: 'none' }
    const data = shallowRef([record])
    const wrapper = mount(() => h(Table, { columns, data: data.value, expandable } as any))
    expect(wrapper.find('tbody td').classes()).toEqual(expect.arrayContaining(['self', 'list']))

    record.flag = true
    data.value = [record]
    await nextTick()
    expect(wrapper.find('tbody td').classes()).toContain('flag')
  })

  it('skips cell updates when `onCell` returns an equal nested `style`', async () => {
    const counter = createUpdateCounter()
    const wrapper = mount(Table, {
      props: {
        columns: makeColumns({ onCell: () => ({ style: { color: 'red' } }) }),
        data: makeData(),
        rowClassName: () => 'a',
      },
      global: { mixins: [counter.mixin] },
    })
    await nextTick()
    counter.reset()

    await wrapper.setProps({ rowClassName: () => 'b' })
    await nextTick()

    if (!isVapor) {
      expect(counter.counts.TableBodyRow).toBe(ROW_COUNT)
      expect(counter.counts.TableCell ?? 0).toBe(0)
    }
  })

  it('does not keep cell props of removed columns', () => {
    const cache: any[] = []
    const rowInfo: any = {
      columnsKey: { value: ['day-1'] },
      nestExpandable: { value: false },
      expandable: { value: false },
      tableContext: { fixedInfoList: [{}], expandIconColumnIndex: 0 },
    }
    for (let day = 1; day <= 30; day += 1) {
      rowInfo.columnsKey.value = [`day-${day}`]
      const column = { onCell: () => ({ 'data-day': day }) } as any
      const { additionalCellProps } = getCellProps(rowInfo, {}, column, 0, 0, 0, 'td', undefined, undefined, cache)
      expect(additionalCellProps).toEqual({ 'data-day': day })
    }
    expect(cache).toHaveLength(1)
  })
})

// A custom cell component gets the functions of `onCell` as props, so it may do more with
// them than listen to an event.
describe.each([false, true])('custom cell component with `onCell` functions (virtual: %s)', (virtual) => {
  const tag = virtual ? 'div' : 'td'
  const Comp: any = virtual ? VirtualTable : Table
  const column = { key: 'name', dataIndex: 'name', width: 140 }

  function mountTable(getProps: () => Record<string, any>) {
    return mount(() => h(Comp, { scroll: virtual ? { x: 140, y: 250 } : undefined, ...getProps() }))
  }

  it('updates a computed that calls the function', async () => {
    const BodyCell = defineComponent({
      props: { onFormat: Function },
      setup(props) {
        const text = computed(() => props.onFormat?.())
        return () => h(tag, { class: 'probe' }, text.value)
      },
    })
    const data = shallowRef([{ key: 'a', name: 'first' }])
    const columns = [{ ...column, onCell: (record: any) => ({ onFormat: () => record.name }) }]
    const components = { body: { cell: BodyCell } }
    const wrapper = mountTable(() => ({ columns, data: data.value, components }))
    await nextTick()
    expect(wrapper.find('.probe').text()).toBe('first')

    data.value = [{ key: 'a', name: 'second' }]
    await nextTick()
    expect(wrapper.find('.probe').text()).toBe('second')
  })

  it('applies a new function after a plain record was mutated and the data replaced', async () => {
    const BodyCell = defineComponent({
      props: { onFormat: Function },
      setup: props => () => h(tag, { class: 'probe' }, props.onFormat?.()),
    })
    const record: Record<string, any> = { key: 'a', format: () => 'first' }
    const data = shallowRef([record])
    const columns = ['cell', 'scope'].map(key => ({
      ...column,
      key,
      rowScope: key === 'scope' ? 'row' : undefined,
      onCell: (item: any) => ({ onFormat: item.format }),
    }))
    const components = { body: { cell: BodyCell } }
    const wrapper = mountTable(() => ({ columns, data: data.value, components }))
    await nextTick()
    const read = () => wrapper.findAll('.probe').map(cell => cell.text())
    expect(read()).toEqual(['first', 'first'])

    record.format = () => 'second'
    data.value = [record]
    await nextTick()
    expect(read()).toEqual(['second', 'second'])
  })

  it('passes the function itself, with its receiver', async () => {
    const onFormat = vi.fn(function (this: any, text: string) {
      return this.prefix + text
    })
    const BodyCell = defineComponent({
      props: { onFormat: Function },
      setup: props => () => h(tag, { class: 'probe' }, props.onFormat?.call({ prefix: '$' }, '12')),
    })
    const columns = [{ ...column, onCell: () => ({ onFormat }) }]
    const wrapper = mountTable(() => ({ columns, data: [{ key: 'a' }], components: { body: { cell: BodyCell } } }))
    await nextTick()
    expect(wrapper.find('.probe').text()).toBe('$12')
  })

  it('saves through the previous function while the cell component is replaced, then uses the new one', async () => {
    const saved: string[] = []
    const Editor = defineComponent({
      emits: ['click'],
      setup(_, { emit }) {
        onBeforeUnmount(() => emit('click'))
        return () => h(tag, { class: 'editor' })
      },
    })
    const mode = ref('edit')
    const columns = [{
      ...column,
      onCell: () => {
        const current = mode.value
        return { 'data-cell': 'a', 'onClick': () => saved.push(current) }
      },
    }]
    const data = [{ key: 'a' }]
    const wrapper = mountTable(() => ({
      columns,
      data,
      components: { body: { cell: mode.value === 'edit' ? Editor : tag } },
    }))
    await nextTick()
    expect(wrapper.find('.editor').exists()).toBe(true)

    // From a custom cell to a native one
    mode.value = 'view'
    await nextTick()
    expect(wrapper.find('.editor').exists()).toBe(false)
    expect(saved).toEqual(['edit'])

    await wrapper.find('[data-cell]').trigger('click')
    expect(saved).toEqual(['edit', 'view'])

    mode.value = 'view again'
    await nextTick()
    await wrapper.find('[data-cell]').trigger('click')
    expect(saved).toEqual(['edit', 'view', 'view again'])
  })
})
