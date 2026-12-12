// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { VirtualTable } from '../src'

// Render every row so the counts do not depend on real windowing.
vi.mock('@v-c/virtual-list', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    default: defineComponent({
      name: 'VirtualList',
      inheritAttrs: false,
      props: ['data'] as any,
      setup(props, { slots, expose }) {
        expose({
          scrollTo: vi.fn(),
          getScrollInfo: () => ({ x: 0, y: 0 }),
          nativeElement: document.createElement('div'),
        })
        return () =>
          h('div', { class: 'mock-virtual-list' }, (props.data || []).map((item: any, index: number) =>
            slots.default?.({ item, index, style: {} })))
      },
    }),
  }
})

const ExpandIcon = defineComponent({
  name: 'CustomExpandIcon',
  setup: () => () => h('span', { class: 'custom-expand-icon' }),
})

const columns = [
  { title: 'A', dataIndex: 'a', key: 'a', width: 100 },
  { title: 'B', dataIndex: 'b', key: 'b', width: 100 },
]
const ROW_COUNT = 10

function makeData() {
  return Array.from({ length: ROW_COUNT }, (_, i) => ({ key: `${i}`, a: `a${i}`, b: `b${i}` }))
}

describe('virtual table re-render', () => {
  it('refreshes the expanded content when expandedRowRender reads new state', async () => {
    const label = ref('first')
    const wrapper = mount(VirtualTable, {
      props: {
        columns,
        data: makeData(),
        rowKey: 'key',
        scroll: { x: 200, y: 200 },
        expandable: {
          defaultExpandedRowKeys: ['0'],
          expandedRowRender: () => h('p', { class: 'detail' }, label.value),
        },
      } as any,
    })
    await nextTick()
    expect(wrapper.findAll('.detail').map(node => node.text())).toEqual(['first'])

    label.value = 'second'
    await nextTick()
    expect(wrapper.findAll('.detail').map(node => node.text())).toEqual(['second'])
  })

  it('re-renders only the changed row\'s cells with a custom `components.ExpandIcon`', async () => {
    const counts: Record<string, number> = {}
    const data = makeData()
    const wrapper = mount(VirtualTable, {
      props: {
        columns,
        data,
        // A new `components` object on every update, as a parent re-render would pass.
        components: { ExpandIcon },
        scroll: { x: 200, y: 120 },
        listItemHeight: 20,
      },
      global: {
        mixins: [{
          updated(this: any) {
            const name = this.$options.name
            if (name) {
              counts[name] = (counts[name] || 0) + 1
            }
          },
        }],
      },
    })
    await nextTick()
    Object.keys(counts).forEach(key => delete counts[key])

    const nextData = data.slice()
    nextData[3] = { ...data[3], a: 'a3-next' }
    await wrapper.setProps({ data: nextData, components: { ExpandIcon } })
    await nextTick()

    expect(wrapper.text()).toContain('a3-next')
    expect(counts.TableVirtualCell ?? 0).toBeLessThanOrEqual(columns.length)
  })

  it('applies `onCell` values read from a plain record mutated before the data is replaced', async () => {
    const data = makeData()
    const wrapper = mount(VirtualTable, {
      props: {
        columns: [{ ...columns[0], onCell: (record: any) => ({ 'data-name': record.a }) }, columns[1]],
        data,
        scroll: { x: 200, y: 120 },
        listItemHeight: 20,
      },
    })
    await nextTick()
    expect(wrapper.find('[data-name="a3"]').exists()).toBe(true)

    data[3].a = 'mutated'
    await wrapper.setProps({ data: data.slice() })
    await nextTick()

    expect(wrapper.find('[data-name="a3"]').exists()).toBe(false)
    expect(wrapper.find('[data-name="mutated"]').exists()).toBe(true)
  })
})
