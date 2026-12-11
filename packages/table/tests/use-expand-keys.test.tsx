// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { computed, defineComponent, h, nextTick, reactive } from 'vue'
import useExpand from '../src/hooks/useExpand'

function setup(props: Record<string, any>) {
  let result!: ReturnType<typeof useExpand<any>>
  mount(defineComponent({
    setup() {
      result = useExpand<any>(props as any, computed(() => props.data), (record: any) => record.key)
      return () => h('div')
    },
  }))
  const [, , expandedKeys, , , onTriggerExpand] = result
  return { expandedKeys, onTriggerExpand }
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
})
