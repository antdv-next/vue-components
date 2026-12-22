import type { DataNode, KeyEntities } from '../src'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import Tree, { conductCheck, convertDataToEntities } from '../src'

const treeData: DataNode[] = [
  {
    key: 'a',
    children: [
      { key: 'a-0', children: [{ key: 'a-0-0' }, { key: 'a-0-1' }] },
      { key: 'a-1', disabled: true, children: [{ key: 'a-1-0' }] },
      { key: 'a-2', disableCheckbox: true },
      { key: 'a-3', checkable: false },
    ],
  },
  { key: 'b', children: [{ key: 'b-0', disabled: true }] },
]

function getEntities(data = treeData) {
  return convertDataToEntities(data).keyEntities
}

/** Count how many entities are read to group them by level */
function countLevelReads(keyEntities: KeyEntities) {
  const count = { value: 0 }
  Object.values(keyEntities).forEach((entity) => {
    const { level } = entity
    Object.defineProperty(entity, 'level', {
      get() {
        count.value += 1
        return level
      },
    })
  })
  return count
}

describe('conductCheck', () => {
  it('groups the same entities by level only once', () => {
    const keyEntities = getEntities()
    const reads = countLevelReads(keyEntities)
    const total = Object.keys(keyEntities).length

    const { checkedKeys, halfCheckedKeys } = conductCheck(['a-0-0'], true, keyEntities)
    conductCheck(checkedKeys, { checked: false, halfCheckedKeys }, keyEntities)
    conductCheck(['b'], true, keyEntities)
    expect(reads.value).toBe(total)

    const nextEntities = getEntities()
    const nextReads = countLevelReads(nextEntities)
    conductCheck(['b'], true, nextEntities)
    expect(nextReads.value).toBe(total)
  })

  it('does not walk the tree without a checked key', () => {
    const keyEntities = getEntities()
    const reads = countLevelReads(keyEntities)
    const getCheckDisabled = vi.fn(() => false)

    expect(conductCheck([], true, keyEntities, getCheckDisabled)).toEqual({ checkedKeys: [], halfCheckedKeys: [] })
    expect(reads.value).toBe(0)
    expect(getCheckDisabled).not.toHaveBeenCalled()
  })

  it('keeps the result and the key order with nodes that can not be checked', () => {
    const keyEntities = getEntities()

    expect(conductCheck(['a'], true, keyEntities)).toEqual({
      checkedKeys: ['a', 'a-0', 'a-0-0', 'a-0-1'],
      halfCheckedKeys: [],
    })
    expect(conductCheck(['a-0-1'], true, keyEntities)).toEqual({
      checkedKeys: ['a-0-1'],
      halfCheckedKeys: ['a-0', 'a'],
    })
    expect(conductCheck(['a-0-1', 'a-0-0'], true, keyEntities)).toEqual({
      checkedKeys: ['a-0-1', 'a-0-0', 'a-0', 'a'],
      halfCheckedKeys: [],
    })
    // Disabled nodes neither pass the state down nor up
    expect(conductCheck(['a-1'], true, keyEntities)).toEqual({ checkedKeys: ['a-1'], halfCheckedKeys: [] })
    expect(conductCheck(['b'], true, keyEntities)).toEqual({ checkedKeys: ['b'], halfCheckedKeys: [] })

    expect(conductCheck(
      ['a', 'a-0', 'a-0-1', 'a-2'],
      { checked: false, halfCheckedKeys: [] },
      keyEntities,
    )).toEqual({ checkedKeys: ['a-0-1', 'a-2'], halfCheckedKeys: ['a-0', 'a'] })
  })

  it('reads the disabled state on every call', () => {
    const data: DataNode[] = [{ key: 'p', children: [{ key: 'p-0' }, { key: 'p-1' }] }]
    const keyEntities = getEntities(data)

    expect(conductCheck(['p'], true, keyEntities).checkedKeys).toEqual(['p', 'p-0', 'p-1'])
    data[0].children![0].disabled = true
    expect(conductCheck(['p'], true, keyEntities).checkedKeys).toEqual(['p', 'p-1'])
    expect(conductCheck(['p'], true, keyEntities, node => node.key === 'p-1').checkedKeys).toEqual(['p', 'p-0'])
  })

  it('sees a reactive map of entities changed in place', () => {
    const keyEntities = reactive({ ...getEntities([{ key: 'p' }]) }) as unknown as KeyEntities
    conductCheck(['p'], true, keyEntities)

    Object.assign(keyEntities, getEntities([{ key: 'p', children: [{ key: 'p-0' }] }]))
    expect(conductCheck(['p'], true, keyEntities).checkedKeys).toEqual(['p', 'p-0'])
  })

  it('warns about missing keys even when nothing else is checked', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(conductCheck(['nope'], true, getEntities())).toEqual({ checkedKeys: [], halfCheckedKeys: [] })
    expect(errorSpy).toHaveBeenCalledWith('Warning: Tree missing follow keys: \'nope\'')
    errorSpy.mockRestore()
  })

  it('keeps the check event of the tree', async () => {
    const onCheck = vi.fn()
    const wrapper = mount(Tree, {
      props: { treeData, checkable: true, defaultExpandAll: true, selectable: false, onCheck } as any,
    })
    const click = (index: number) => wrapper.findAll('.vc-tree-checkbox')[index].trigger('click')

    await click(2)
    expect(onCheck.mock.lastCall![0]).toEqual(['a-0-0'])
    expect(onCheck.mock.lastCall![1].halfCheckedKeys).toEqual(['a-0', 'a'])

    await click(0)
    expect(onCheck.mock.lastCall![0]).toEqual(['a-0-0', 'a', 'a-0', 'a-0-1'])

    await click(2)
    expect(onCheck.mock.lastCall![0]).toEqual(['a-0-1'])
    expect(onCheck.mock.lastCall![1].halfCheckedKeys).toEqual(['a-0', 'a'])
    wrapper.unmount()
  })
})
