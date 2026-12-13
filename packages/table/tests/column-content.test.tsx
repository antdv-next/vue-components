// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref, shallowRef } from 'vue'
import Table, { INTERNAL_HOOKS, VirtualTable } from '../src'

// Render every row, so the cells can be counted without real windowing.
vi.mock('@v-c/virtual-list', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      name: 'VirtualList',
      inheritAttrs: false,
      props: ['data'] as any,
      setup(props: any, { slots, expose }) {
        expose({
          scrollTo: vi.fn(),
          getScrollInfo: () => ({ x: 0, y: 0 }),
          nativeElement: document.createElement('div'),
        })
        return () =>
          h('div', (props.data || []).map((item: any, index: number) =>
            slots.default?.({ item, index, style: {} })))
      },
    }),
  }
})

const ROW_COUNT = 3
const data = Array.from({ length: ROW_COUNT }, (_, r) => ({ key: `${r}`, a: `a${r}`, b: `b${r}` }))

describe.each([
  ['Table', Table, {}],
  ['VirtualTable', VirtualTable, { scroll: { x: 200, y: 120 }, listItemHeight: 20 }],
] as [string, any, Record<string, any>][])('column content in %s', (_name, Component, extraProps) => {
  function mountTable(columns: any[], bodyCell: (ctx: any) => any, props: Record<string, any> = {}) {
    const spy = vi.fn(bodyCell)
    const wrapper = mount(Component, {
      props: { ...extraProps, columns, data, bodyCell: spy, ...props },
    })
    return { wrapper, spy }
  }

  // The text of one column, row by row.
  function columnText(wrapper: any, colIndex = 0) {
    return data.map(({ key }) =>
      wrapper.find(`[data-row-key="${key}"]`).findAll('.vc-table-cell')[colIndex].text())
  }

  const fill = (text: string) => Array.from({ length: ROW_COUNT }).fill(text)

  it('refreshes the cells of a column whose title or custom field changes', async () => {
    const a = { title: 'A', dataIndex: 'a', key: 'a', width: 100, editable: false }
    const b = { title: 'B', dataIndex: 'b', key: 'b', width: 100, editable: false }
    const { wrapper, spy } = mountTable([a, b], ({ column }) => `${column.title}:${column.editable}`)
    expect(columnText(wrapper)).toEqual(fill('A:false'))
    spy.mockClear()

    await wrapper.setProps({ columns: [{ ...a, title: 'Renamed' }, b] })
    expect(columnText(wrapper)).toEqual(fill('Renamed:false'))
    // Compared per column: the cells of the other column are left alone.
    expect(columnText(wrapper, 1)).toEqual(fill('B:false'))
    expect(spy).toHaveBeenCalledTimes(ROW_COUNT)

    await wrapper.setProps({ columns: [{ ...a, title: 'Renamed', editable: true }, b] })
    expect(columnText(wrapper)).toEqual(fill('Renamed:true'))
  })

  it('refreshes when a custom field is added or removed', async () => {
    const a = { title: 'A', dataIndex: 'a', key: 'a', width: 100 }
    const { wrapper } = mountTable([a], ({ column }) => `${'editable' in column}:${column.editable}`)
    expect(columnText(wrapper)).toEqual(fill('false:undefined'))

    await wrapper.setProps({ columns: [{ ...a, editable: 1 }] })
    expect(columnText(wrapper)).toEqual(fill('true:1'))

    await wrapper.setProps({ columns: [a] })
    expect(columnText(wrapper)).toEqual(fill('false:undefined'))
  })

  it('refreshes when a nested custom field or a custom function changes', async () => {
    const make = (options: string[], suffix: string) => [{
      title: 'A',
      dataIndex: 'a',
      key: 'a',
      width: 100,
      meta: { options },
      format: (value: string) => value + suffix,
    }]
    const { wrapper } = mountTable(
      make(['x'], '!'),
      ({ column, text }) => `${column.format(text)} ${column.meta.options.join()}`,
    )
    expect(columnText(wrapper)).toEqual(['a0! x', 'a1! x', 'a2! x'])

    await wrapper.setProps({ columns: make(['x', 'y'], '!') })
    expect(columnText(wrapper)).toEqual(['a0! x,y', 'a1! x,y', 'a2! x,y'])

    await wrapper.setProps({ columns: make(['x', 'y'], '?') })
    expect(columnText(wrapper)).toEqual(['a0? x,y', 'a1? x,y', 'a2? x,y'])
  })

  it('follows a reactive column changed in place after it was replaced by an equal one', async () => {
    const make = () => [{ title: 'A', dataIndex: 'a', key: 'a', width: 100, meta: { editable: false } }]
    const columns = ref(make())
    const wrapper = mount(defineComponent({
      setup: () => () => h(Component, {
        ...extraProps,
        columns: columns.value,
        data,
        bodyCell: ({ column }: any) => `${column.title}:${column.meta.editable}`,
      }),
    }))
    columns.value = make()
    await nextTick()

    columns.value[0].meta.editable = true
    await nextTick()
    expect(columnText(wrapper)).toEqual(fill('A:true'))

    columns.value[0].title = 'Renamed'
    await nextTick()
    expect(columnText(wrapper)).toEqual(fill('Renamed:true'))
  })

  it('refreshes when `bodyCell` changes a column in place', async () => {
    const columns = [{ title: 'A', dataIndex: 'a', key: 'a', width: 100, meta: { editing: false } }]
    let current: any
    const { wrapper } = mountTable(columns, ({ column }) => {
      current = column
      return `${column.active}:${column.meta.editing}`
    })
    current.meta.editing = true
    current.active = 1
    await nextTick()
    expect(columnText(wrapper)).toEqual(fill('1:true'))
  })

  it('unwraps a ref in a column and never writes to it', async () => {
    const title = ref('A')
    const a = { dataIndex: 'a', key: 'a', width: 100 }
    const columns = shallowRef<any[]>([{ ...a, title }])
    const wrapper = mount(defineComponent({
      setup: () => () => h(Component, {
        ...extraProps,
        columns: columns.value,
        data,
        bodyCell: ({ column }: any) => column.title,
      }),
    }))
    title.value = 'A2'
    await nextTick()
    expect(columnText(wrapper)).toEqual(fill('A2'))

    columns.value = [{ ...a, title: 'B' }]
    await nextTick()
    expect(columnText(wrapper)).toEqual(fill('B'))
    expect(title.value).toBe('A2')
  })

  it('refreshes the leaf columns of nested groups', async () => {
    const make = (title: string, fixed?: string) => [{
      title: 'Group',
      fixed,
      children: [{
        title: 'Inner',
        children: [
          { title, dataIndex: 'a', key: 'a', width: 100 },
          { title: 'B', dataIndex: 'b', key: 'b', width: 100 },
        ],
      }],
    }]
    const { wrapper, spy } = mountTable(make('A'), ({ column }) => `${column.title}:${column.fixed}`)
    expect(columnText(wrapper)).toEqual(fill('A:undefined'))
    spy.mockClear()

    await wrapper.setProps({ columns: make('Renamed') })
    expect(columnText(wrapper)).toEqual(fill('Renamed:undefined'))
    expect(spy).toHaveBeenCalledTimes(ROW_COUNT)

    // Inherited from the group
    await wrapper.setProps({ columns: make('Renamed', 'left') })
    expect(columnText(wrapper)).toEqual(fill('Renamed:start'))
    expect(columnText(wrapper, 1)).toEqual(fill('B:start'))
  })

  it('refreshes columns changed by `transformColumns`, ignoring generated fields that are not read', async () => {
    const sortOrder = ref('none')
    const transformColumns = (columns: any[]) => columns.map(column => ({
      ...column,
      // New on every run, like the sorter / filter titles and cell props of antdv-next
      title: h('span', column.title),
      onHeaderCell: () => ({}),
      sortOrder: sortOrder.value,
    }))
    const a = { title: 'A', dataIndex: 'a', key: 'a', width: 100, editable: false }
    const { wrapper, spy } = mountTable(
      [a],
      ({ column }) => `${column.editable}:${column.sortOrder}`,
      { internalHooks: INTERNAL_HOOKS, transformColumns },
    )
    expect(columnText(wrapper)).toEqual(fill('false:none'))
    spy.mockClear()

    await wrapper.setProps({ columns: [{ ...a }] })
    expect(spy).not.toHaveBeenCalled()

    await wrapper.setProps({ columns: [{ ...a, editable: true }] })
    expect(columnText(wrapper)).toEqual(fill('true:none'))

    sortOrder.value = 'ascend'
    await nextTick()
    expect(columnText(wrapper)).toEqual(fill('true:ascend'))
  })

  it('keeps each column with its cells when columns are reordered, inserted or removed', async () => {
    const a = { title: 'A', dataIndex: 'a', key: 'a', width: 100 }
    const b = { title: 'B', dataIndex: 'b', key: 'b', width: 100 }
    const c = { title: 'C', key: 'c', width: 100 }
    const { wrapper } = mountTable([a, b], ({ column, text }) => `${column.title}:${column.dataIndex && text}`)

    await wrapper.setProps({ columns: [b, { ...a, title: 'A2' }] })
    expect(columnText(wrapper, 0)).toEqual(['B:b0', 'B:b1', 'B:b2'])
    expect(columnText(wrapper, 1)).toEqual(['A2:a0', 'A2:a1', 'A2:a2'])

    await wrapper.setProps({ columns: [c, b, a] })
    expect(columnText(wrapper, 0)).toEqual(fill('C:undefined'))
    expect(columnText(wrapper, 2)).toEqual(['A:a0', 'A:a1', 'A:a2'])

    await wrapper.setProps({ columns: [{ ...a, title: 'A3' }] })
    expect(columnText(wrapper, 0)).toEqual(['A3:a0', 'A3:a1', 'A3:a2'])
  })

  it('does not re-run `bodyCell` for inline columns that are equal', async () => {
    const tick = ref(0)
    const spy = vi.fn(({ column, text }: any) =>
      `${column.title} ${column.dataIndex.join()} ${column.meta.options[0].value} ${text}`)
    const wrapper = mount(defineComponent({
      setup: () => () => h(Component, {
        ...extraProps,
        'data-tick': tick.value,
        data,
        'bodyCell': spy,
        // Everything here is a new object or function on every render
        'columns': ['a', 'b'].map(key => ({
          title: key,
          dataIndex: [key],
          key,
          width: 100,
          meta: { options: [{ value: 1 }] },
          render: (value: any) => `${value}!`,
          onCell: () => ({ class: 'cell', onClick: () => {} }),
          onHeaderCell: () => ({}),
        })),
      }),
    }))
    expect(columnText(wrapper)).toEqual(['a a 1 a0!', 'a a 1 a1!', 'a a 1 a2!'])
    expect(spy).toHaveBeenCalledTimes(ROW_COUNT * 2)
    spy.mockClear()

    for (let i = 0; i < 3; i += 1) {
      tick.value += 1
      await nextTick()
    }
    expect(spy).not.toHaveBeenCalled()
  })

  it('does not re-run `bodyCell` for a new node from an inline `render`, unless it reads `text`', async () => {
    const suffix = ref('!')
    const makeSpy = (bodyCell: (ctx: any) => any) => vi.fn(bodyCell)
    const onlyColumn = makeSpy(({ column }) => (column.key === 'a' ? column.title : undefined))
    const withText = makeSpy(({ column, text }) => (column.key === 'a' ? [h('i', text)] : undefined))
    const bodyCell = shallowRef(onlyColumn)
    const wrapper = mount(defineComponent({
      setup: () => () => h(Component, {
        ...extraProps,
        data,
        bodyCell: bodyCell.value,
        columns: ['a', 'b'].map(key => ({
          title: key,
          dataIndex: key,
          key,
          width: 100,
          render: (value: any) => h('b', value + suffix.value),
        })),
      }),
    }))
    expect(columnText(wrapper, 0)).toEqual(fill('a'))
    expect(columnText(wrapper, 1)).toEqual(['b0!', 'b1!', 'b2!'])
    onlyColumn.mockClear()

    suffix.value = '?'
    await nextTick()
    expect(onlyColumn).not.toHaveBeenCalled()
    // `bodyCell` returns nothing here, so the cell shows the result of `render`
    expect(columnText(wrapper, 1)).toEqual(['b0?', 'b1?', 'b2?'])

    bodyCell.value = withText
    await nextTick()
    expect(columnText(wrapper, 0)).toEqual(['a0?', 'a1?', 'a2?'])
    suffix.value = '.'
    await nextTick()
    expect(columnText(wrapper, 0)).toEqual(['a0.', 'a1.', 'a2.'])
  })

  it('does not re-run `bodyCell` for unrelated renders such as `loading`', async () => {
    const loading = ref(false)
    const spy = vi.fn(({ column, text }: any) => `${column.title} ${text}`)
    const columns = [{ title: 'A', dataIndex: 'a', key: 'a', width: 100 }]
    mount(defineComponent({
      setup: () => () => h(Component, {
        ...extraProps,
        columns,
        data,
        bodyCell: spy,
        className: loading.value ? 'loading' : '',
        scroll: { x: 200, y: 120 },
      }),
    }))
    spy.mockClear()

    loading.value = true
    await nextTick()
    loading.value = false
    await nextTick()
    expect(spy).not.toHaveBeenCalled()
  })

  // Vue can't track a plain record, but `bodyCell` must not get an old `text` next to it.
  it.each([
    ['is replaced', true],
    ['depends on a changed value', false],
  ])('reads a plain record again when `bodyCell` %s', async (_, replaced) => {
    const render = vi.fn((value: string) => `[${value}]`)
    const usesText = ({ text, record }: any) => `${text}/${record.a}`
    const usesDefault = () => undefined

    const run = async (extra: Record<string, any>, cell: (ctx: any) => any) => {
      const version = ref(0)
      const createBodyCell = () => (ctx: any) => {
        void version.value
        return cell(ctx)
      }
      const rows = [{ key: '0', a: 'old' }]
      const columns = [{ title: 'A', dataIndex: 'a', key: 'a', width: 100, ...extra }]
      const wrapper = mount(Component, { props: { ...extraProps, columns, data: rows, bodyCell: createBodyCell() } })
      const result = [] as string[]
      for (const value of ['new', 'newer']) {
        rows[0].a = value
        if (replaced) {
          await wrapper.setProps({ data: [...rows], bodyCell: createBodyCell() })
        }
        else {
          version.value += 1
          await nextTick()
        }
        result.push(wrapper.find('[data-row-key="0"] .vc-table-cell').text())
      }
      return result
    }

    expect(await run({}, usesText)).toEqual(['new/new', 'newer/newer'])
    expect(await run({}, usesDefault)).toEqual(['new', 'newer'])
    expect(await run({ render }, usesText)).toEqual(['[new]/new', '[newer]/newer'])
    render.mockClear()
    expect(await run({ render }, usesDefault)).toEqual(['[new]', '[newer]'])
    // Once for the mount and once for each update
    expect(render).toHaveBeenCalledTimes(3)
  })

  it('asks `shouldCellUpdate` when a column changes', async () => {
    const make = (title: string, update: boolean) =>
      [{ title, dataIndex: 'a', key: 'a', width: 100, shouldCellUpdate: () => update }]

    const skipped = mountTable(make('A', false), ({ column }) => column.title)
    await skipped.wrapper.setProps({ columns: make('Renamed', false) })
    expect(columnText(skipped.wrapper)).toEqual(fill('A'))

    const updated = mountTable(make('A', true), ({ column }) => column.title)
    await updated.wrapper.setProps({ columns: make('Renamed', true) })
    expect(columnText(updated.wrapper)).toEqual(fill('Renamed'))
  })

  it('refreshes `headerCell` when only a custom field changes', async () => {
    const make = (editable: boolean) => [{
      title: 'Group',
      editable,
      children: [{ title: 'A', dataIndex: 'a', key: 'a', width: 100, editable }],
    }]
    const { wrapper } = mountTable(make(false), () => undefined, {
      headerCell: ({ column }: any) => `${column.title}:${column.editable}`,
    })
    const headers = () => wrapper.findAll('thead th').map(node => node.text()).filter(Boolean)
    expect(headers()).toEqual(['Group:false', 'A:false'])

    await wrapper.setProps({ columns: make(true) })
    expect(headers()).toEqual(['Group:true', 'A:true'])
  })
})
