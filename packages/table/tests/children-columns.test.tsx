// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, ref, resolveComponent } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Table, { Column, ColumnGroup } from '../src'

// Slots render DOM nodes in Vapor, which carry no data: columns can only be passed as `columns`
const itVdom = it.skipIf(!!(Table as any).__vapor)

const data = [
  { key: '1', a: 'a1', b: 'b1', c: 'c1' },
  { key: '2', a: 'a2', b: 'b2', c: 'c2' },
]

function headerRows(wrapper: any): string[][] {
  return wrapper.findAll('thead tr').map((tr: any) => tr.findAll('th').map((th: any) => th.text()))
}

function bodyRows(wrapper: any): string[][] {
  return wrapper.findAll('tbody tr').map((tr: any) => tr.findAll('td').map((td: any) => td.text()))
}

describe('table columns declared as children', () => {
  let warnSpy: any
  let errorSpy: any

  beforeEach(() => {
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  // Covers "Maximum recursive updates exceeded" and "Slot invoked outside of the render function"
  afterEach(() => {
    const messages = [...warnSpy.mock.calls, ...errorSpy.mock.calls].map(args => String(args[0]))
    warnSpy.mockRestore()
    errorSpy.mockRestore()
    expect(messages).toEqual([])
  })

  itVdom('renders flat columns', async () => {
    const App = defineComponent(() => () => (
      <Table data={data}>
        <Column title="A" dataIndex="a" key="a" width={100} />
        <Column title="B" dataIndex="b" key="b" />
        <Column title="Action" key="action" render={(_: any, record: any) => <a>{`open ${record.key}`}</a>} />
      </Table>
    ))
    const wrapper = mount(App)

    const check = () => {
      expect(headerRows(wrapper)).toEqual([['A', 'B', 'Action']])
      expect(bodyRows(wrapper)).toEqual([['a1', 'b1', 'open 1'], ['a2', 'b2', 'open 2']])
      expect(wrapper.find('col').attributes('style')).toContain('width: 100px')
    }
    check()
    await nextTick()
    check()
    wrapper.unmount()
  })

  itVdom('renders nested column groups', async () => {
    const App = defineComponent(() => () => (
      <Table data={data}>
        <ColumnGroup title="Outer">
          <ColumnGroup title="Inner">
            <Column title="A" dataIndex="a" key="a" />
            <Column title="B" dataIndex="b" key="b" />
          </ColumnGroup>
        </ColumnGroup>
        <Column title="C" key="c" render={(_: any, record: any) => record.c} />
      </Table>
    ))
    const wrapper = mount(App)

    const check = () => {
      expect(headerRows(wrapper)).toEqual([['Outer', 'C'], ['Inner'], ['A', 'B']])
      expect(bodyRows(wrapper)).toEqual([['a1', 'b1', 'c1'], ['a2', 'b2', 'c2']])
    }
    check()
    await nextTick()
    check()
    wrapper.unmount()
  })

  itVdom('creates each body cell only once on mount', async () => {
    const render = vi.fn((value: any) => value)
    const wrapper = mount(() => (
      <Table data={data}>
        <ColumnGroup title="Group">
          <Column title="A" dataIndex="a" key="a" render={render} />
        </ColumnGroup>
      </Table>
    ))
    const cell = wrapper.find('tbody td').element
    await nextTick()

    expect(render).toHaveBeenCalledTimes(data.length)
    expect(wrapper.find('tbody td').element).toBe(cell)
    wrapper.unmount()
  })

  itVdom('updates when the owner renders a new title', async () => {
    const App = defineComponent({
      props: ['flat', 'group', 'leaf'],
      setup: (props: any) => () => (
        <Table data={data}>
          <Column title={props.flat} dataIndex="c" key="c" />
          <ColumnGroup title={props.group}>
            <Column title={props.leaf} dataIndex="a" key="a" />
          </ColumnGroup>
        </Table>
      ),
    })
    const wrapper = mount(App, { props: { flat: 'C', group: 'Group', leaf: 'A' } })
    expect(headerRows(wrapper)).toEqual([['C', 'Group'], ['A']])

    await wrapper.setProps({ flat: 'C2' })
    expect(headerRows(wrapper)).toEqual([['C2', 'Group'], ['A']])
    await wrapper.setProps({ group: 'Group2' })
    expect(headerRows(wrapper)).toEqual([['C2', 'Group2'], ['A']])
    await wrapper.setProps({ leaf: 'A2' })
    expect(headerRows(wrapper)).toEqual([['C2', 'Group2'], ['A2']])
    expect(bodyRows(wrapper)).toEqual([['c1', 'a1'], ['c2', 'a2']])
    wrapper.unmount()
  })

  itVdom('updates when state that only the slots read changes', async () => {
    const flat = ref('C')
    const leaf = ref('A')
    const ownerRender = vi.fn()
    const App = defineComponent(() => () => {
      ownerRender()
      return (
        <Table data={data}>
          <Column title={flat.value} dataIndex="c" key="c" />
          <ColumnGroup title="Group">
            <Column title={leaf.value} dataIndex="a" key="a" />
          </ColumnGroup>
        </Table>
      )
    })
    const wrapper = mount(App)

    flat.value = 'C2'
    await nextTick()
    expect(headerRows(wrapper)).toEqual([['C2', 'Group'], ['A']])
    leaf.value = 'A2'
    await nextTick()
    expect(headerRows(wrapper)).toEqual([['C2', 'Group'], ['A2']])
    expect(ownerRender).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  itVdom('resolves components in a group slot that runs again outside of a render', async () => {
    const leaf = ref('A')
    const App = defineComponent(() => () => (
      <Table data={data}>
        <ColumnGroup title="Group">
          {{
            default: () => {
              const Title = resolveComponent('LocalTitle') as any
              return <Column title={<Title text={leaf.value} />} dataIndex="a" key="a" />
            },
          }}
        </ColumnGroup>
      </Table>
    ))
    ;(App as any).components = {
      LocalTitle: defineComponent({ props: ['text'], setup: (props: any) => () => <b>{props.text}</b> }),
    }
    const wrapper = mount(App)
    expect(wrapper.find('thead b').text()).toBe('A')

    leaf.value = 'A2'
    await nextTick()
    expect(wrapper.find('thead b').text()).toBe('A2')
    wrapper.unmount()
  })

  itVdom('adds and removes columns', async () => {
    const App = defineComponent({
      props: ['showB', 'showGroup'],
      setup: (props: any) => () => (
        <Table data={data}>
          <Column title="C" dataIndex="c" key="c" />
          {props.showGroup
            ? (
                <ColumnGroup title="Group">
                  <Column title="A" dataIndex="a" key="a" />
                  {props.showB ? <Column title="B" dataIndex="b" key="b" /> : null}
                </ColumnGroup>
              )
            : null}
        </Table>
      ),
    })
    const wrapper = mount(App, { props: { showB: false, showGroup: false } })
    expect(bodyRows(wrapper)).toEqual([['c1'], ['c2']])

    await wrapper.setProps({ showGroup: true })
    expect(headerRows(wrapper)).toEqual([['C', 'Group'], ['A']])
    expect(bodyRows(wrapper)).toEqual([['c1', 'a1'], ['c2', 'a2']])

    await wrapper.setProps({ showB: true })
    expect(headerRows(wrapper)).toEqual([['C', 'Group'], ['A', 'B']])
    expect(bodyRows(wrapper)).toEqual([['c1', 'a1', 'b1'], ['c2', 'a2', 'b2']])

    await wrapper.setProps({ showGroup: false })
    expect(headerRows(wrapper)).toEqual([['C']])
    expect(bodyRows(wrapper)).toEqual([['c1'], ['c2']])
    wrapper.unmount()
  })

  itVdom('keeps the columns when the owner renders again without changing them', async () => {
    const onCell = vi.fn(() => ({}))
    const onHeaderCell = vi.fn(() => ({}))
    const App = defineComponent({
      props: ['className', 'title'],
      setup: (props: any) => () => (
        <Table data={data} className={props.className}>
          <ColumnGroup title={props.title}>
            <Column title="A" dataIndex="a" key="a" onCell={onCell} onHeaderCell={onHeaderCell} />
          </ColumnGroup>
          <Column title="C" dataIndex="c" key="c" onCell={onCell} onHeaderCell={onHeaderCell} />
        </Table>
      ),
    })
    const wrapper = mount(App, { props: { className: 'one', title: 'Group' } })
    await nextTick()
    onCell.mockClear()
    onHeaderCell.mockClear()

    await wrapper.setProps({ className: 'two' })
    expect(wrapper.find('.vc-table').classes()).toContain('two')
    expect(onCell).not.toHaveBeenCalled()
    expect(onHeaderCell).not.toHaveBeenCalled()

    // The spies do see a rebuild
    await wrapper.setProps({ title: 'Group2' })
    expect(onCell).toHaveBeenCalled()
    expect(onHeaderCell).toHaveBeenCalled()
    wrapper.unmount()
  })

  itVdom('keeps inline `render` columns when only the table itself renders again', async () => {
    const slot = vi.fn()
    const onCell = vi.fn(() => ({}))
    const App = defineComponent(() => () => (
      <Table data={data} scroll={{ x: 1000 }}>
        {{
          default: () => {
            slot()
            return (
              <ColumnGroup title="Group">
                <Column title="A" key="a" render={(_: any, record: any) => record.a} onCell={onCell} />
              </ColumnGroup>
            )
          },
        }}
      </Table>
    ))
    const wrapper = mount(App)
    await nextTick()
    slot.mockClear()
    onCell.mockClear()

    const content = wrapper.find('.vc-table-content')
    Object.defineProperties(content.element, {
      scrollWidth: { value: 1000 },
      clientWidth: { value: 100 },
      scrollLeft: { value: 50, writable: true },
    })
    await content.trigger('scroll')

    expect(wrapper.find('.vc-table').classes()).toContain('vc-table-fix-start-shadow-show')
    expect(slot).not.toHaveBeenCalled()
    expect(onCell).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('prefers `columns` over children', () => {
    const wrapper = mount(() => (
      <Table data={data} columns={[{ title: 'B', dataIndex: 'b', key: 'b' }]}>
        <Column title="A" dataIndex="a" key="a" />
      </Table>
    ))
    expect(headerRows(wrapper)).toEqual([['B']])
    expect(bodyRows(wrapper)).toEqual([['b1'], ['b2']])
    wrapper.unmount()
  })

  itVdom('takes props the way a template passes them', () => {
    const wrapper = mount(() => (
      <Table data={data} scroll={{ x: 500 }}>
        {h(Column as any, { 'key': 'a', 'title': 'A', 'data-index': 'a', 'row-scope': 'row', 'fixed': '' })}
        {h(Column as any, { 'key': 'b', 'title': 'B', 'data-index': 'b', 'ellipsis': '', 'class-name': 'own' })}
        {h(Column as any, { 'key': 'c', 'title': 'C', 'data-index': 'c', 'hidden': '' })}
      </Table>
    ))
    expect(headerRows(wrapper).at(-1)).toEqual(['A', 'B'])
    // The cells of A are `th`
    expect(bodyRows(wrapper).slice(-2)).toEqual([['b1'], ['b2']])
    const rows = wrapper.findAll('tbody tr:not([aria-hidden])')
    expect(rows[0].find('th').attributes('scope')).toBe('row')
    expect(rows[0].find('th').classes()).toContain('vc-table-cell-fix')
    expect(rows[0].find('td').classes()).toEqual(expect.arrayContaining(['vc-table-cell-ellipsis', 'own']))
    wrapper.unmount()
  })

  itVdom('renders the body on the server', async () => {
    const html = await renderToString(createSSRApp(() => (
      <Table data={data} scroll={{ x: 500 }}>
        <ColumnGroup title="Group">
          <Column title="A" dataIndex="a" key="a" fixed="left" width={100} />
        </ColumnGroup>
        <Column title="C" dataIndex="c" key="c" />
      </Table>
    )))
    const root = document.createElement('div')
    root.innerHTML = html

    const cells = Array.from(root.querySelectorAll('tbody tr:not([aria-hidden]) td'))
    expect(cells.map(td => td.textContent)).toEqual(['a1', 'c1', 'a2', 'c2'])
    expect(cells[0].classList.contains('vc-table-cell-fix')).toBe(true)
  })
})
