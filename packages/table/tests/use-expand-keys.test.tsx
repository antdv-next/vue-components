// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick, reactive, ref } from 'vue'
import Table from '../src'
import useExpand from '../src/hooks/useExpand'

function setup(props: Record<string, any>) {
  let result!: ReturnType<typeof useExpand<any>>
  mount(defineComponent({
    setup() {
      result = useExpand<any>(props as any, computed(() => props.data), (record: any) => record.key)
      return () => h('div')
    },
  }))
  const [, , expandedKeys, expandIcon, , onTriggerExpand] = result
  return { expandedKeys, expandIcon, onTriggerExpand }
}

describe('useExpand expanded keys identity', () => {
  it('keeps the same Set when data changes', async () => {
    const props = reactive<Record<string, any>>({
      data: [{ key: '1' }, { key: '2' }],
      expandable: { expandedRowKeys: ['1'] },
    })
    const { expandedKeys } = setup(props)
    const before = expandedKeys.value

    props.data = [{ key: '1' }, { key: '2' }, { key: '3' }]
    await nextTick()

    expect(expandedKeys.value).toBe(before)
  })

  it('keeps the same Set when a controlled table toggles without updating the keys', async () => {
    const props = reactive<Record<string, any>>({
      data: [{ key: '1' }, { key: '2' }],
      expandable: { expandedRowKeys: ['1'] },
    })
    const { expandedKeys, onTriggerExpand } = setup(props)
    const before = expandedKeys.value

    // Only the inner keys change; the controlled keys still win.
    onTriggerExpand(props.data[1])
    await nextTick()

    expect(expandedKeys.value).toBe(before)
    expect([...expandedKeys.value]).toEqual(['1'])
  })

  it('returns a new Set when the keys change', async () => {
    const props = reactive<Record<string, any>>({
      data: [{ key: '1' }, { key: '2' }],
      expandable: { expandedRowKeys: ['1'] },
    })
    const { expandedKeys, onTriggerExpand } = setup(props)
    const controlledBefore = expandedKeys.value

    props.expandable = { expandedRowKeys: ['1', '2'] }
    await nextTick()
    expect(expandedKeys.value).not.toBe(controlledBefore)
    expect([...expandedKeys.value]).toEqual(['1', '2'])

    // Uncontrolled: toggling updates the inner keys and the Set.
    props.expandable = {}
    await nextTick()
    const uncontrolledBefore = expandedKeys.value
    onTriggerExpand(props.data[0])
    await nextTick()
    expect(expandedKeys.value).not.toBe(uncontrolledBefore)
    expect([...expandedKeys.value]).toEqual(['1'])
  })

  it('tracks in-place mutations of a reactive controlled keys array', async () => {
    const keys = ref<string[]>([])
    const props = reactive<Record<string, any>>({
      data: [{ key: '1' }, { key: '2' }],
      expandable: { expandedRowKeys: keys.value },
    })
    const { expandedKeys } = setup(props)

    keys.value.push('1')
    await nextTick()
    expect([...expandedKeys.value]).toEqual(['1'])

    // A later mutation must still be tracked after a recompute.
    keys.value.push('2')
    await nextTick()
    expect([...expandedKeys.value]).toEqual(['1', '2'])

    keys.value.splice(0, 1)
    await nextTick()
    expect([...expandedKeys.value]).toEqual(['2'])
  })

  it('does not treat duplicate keys as an unchanged key set', async () => {
    const props = reactive<Record<string, any>>({
      data: [{ key: 'a' }, { key: 'b' }],
      expandable: { expandedRowKeys: ['a', 'b'] },
    })
    const { expandedKeys } = setup(props)
    expect([...expandedKeys.value]).toEqual(['a', 'b'])

    props.expandable = { expandedRowKeys: ['a', 'a'] }
    await nextTick()
    expect([...expandedKeys.value]).toEqual(['a'])

    // Same keys with a duplicate still reuse the Set.
    const before = expandedKeys.value
    props.expandable = { expandedRowKeys: ['a'] }
    await nextTick()
    expect(expandedKeys.value).toBe(before)
  })

  it('keeps the custom expand icon renderer when `components` changes but `ExpandIcon` does not', async () => {
    const ExpandIcon = () => null
    const props = reactive<Record<string, any>>({
      data: [{ key: '1' }],
      components: { ExpandIcon },
    })
    const { expandIcon } = setup(props)
    const before = expandIcon.value

    props.components = { ExpandIcon }
    await nextTick()
    expect(expandIcon.value).toBe(before)

    const NextExpandIcon = () => null
    props.components = { ExpandIcon: NextExpandIcon }
    await nextTick()
    expect(expandIcon.value).not.toBe(before)
  })

  it('emits keys in the latest controlled order', async () => {
    const onExpandedRowsChange = vi.fn()
    const onUpdate = vi.fn()
    const getProps = (expandedRowKeys: string[]) => ({
      'columns': [{ title: 'Key', dataIndex: 'key', key: 'key' }],
      'data': [{ key: 'a' }, { key: 'b' }, { key: 'c' }],
      'expandable': {
        expandedRowKeys,
        expandedRowRender: () => 'detail',
        showExpandAll: true,
        onExpandedRowsChange,
      },
      'onUpdate:expandedRowKeys': onUpdate,
    })
    const wrapper = mount(Table, { props: getProps(['a', 'b']) as any })
    await nextTick()

    // Same keys, new order: the lookup Set is reused, the events must not be.
    await wrapper.setProps(getProps(['b', 'a']) as any)
    await wrapper.find('tr[data-row-key="c"] .vc-table-row-expand-icon').trigger('click')
    expect(onExpandedRowsChange).toHaveBeenLastCalledWith(['b', 'a', 'c'])
    expect(onUpdate).toHaveBeenLastCalledWith(['b', 'a', 'c'])

    onExpandedRowsChange.mockClear()
    onUpdate.mockClear()
    await wrapper.find('thead .vc-table-row-expand-icon').trigger('click')
    expect(onExpandedRowsChange).toHaveBeenLastCalledWith(['b', 'a', 'c'])
    expect(onUpdate).toHaveBeenLastCalledWith(['b', 'a', 'c'])
  })
})
