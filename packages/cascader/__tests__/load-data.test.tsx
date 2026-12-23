import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { reactive, shallowRef } from 'vue'
import Cascader from '../src'
import { click, flush, getCell, getColumns, press, query, queryAll, texts } from './shared'

let wrapper: any

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

const loadingIcons = () => texts('.vc-cascader-menu-item-loading .vc-cascader-menu-item-loading-icon')

describe('cascader loadData', () => {
  it('loads the children of an option', async () => {
    const options = shallowRef<any[]>([
      { label: 'A', value: 'a', isLeaf: false },
      { label: 'B', value: 'b', isLeaf: false },
      { label: 'C', value: 'c' },
    ])
    const loadData = vi.fn()
    const onChange = vi.fn()
    wrapper = mount(() => (
      <Cascader defaultOpen options={options.value} loadData={loadData} loadingIcon="loading" onChange={onChange} />
    ), { attachTo: document.body })
    await flush()
    expect(queryAll('.vc-cascader-menu-item-expand')).toHaveLength(2)

    await click(getCell('a'))
    await click(getCell('b'))
    expect(loadData.mock.calls).toEqual([[[options.value[0]]], [[options.value[1]]]])
    expect(getCell('a').className).toContain('vc-cascader-menu-item-loading')
    expect(loadingIcons()).toEqual(['loading', 'loading'])
    expect(queryAll('.vc-cascader-menu-item-expand-icon')).toHaveLength(0)

    // As in the docs: the option itself is changed, and the list replaced
    loadData.mock.calls[1][0][0].children = [{ label: 'B1', value: 'b1' }]
    options.value = [...options.value]
    await flush()
    expect(getCell('b').className).not.toContain('loading')
    expect(loadingIcons()).toEqual(['loading'])
    expect(getColumns()).toEqual([['A', 'B', 'C'], ['B1']])

    // Nothing to load after all
    options.value = options.value.map(option => option.value === 'a' ? { ...option, isLeaf: true } : option)
    await flush()
    expect(loadingIcons()).toEqual([])
    await click(getCell('b', 'b1'))
    expect(onChange.mock.calls[0][0]).toEqual(['b', 'b1'])
  })

  it('follows reactive options', async () => {
    const options = reactive<any[]>([{ label: 'A', value: 1, isLeaf: false }])
    const loadData = vi.fn()
    wrapper = mount(Cascader as any, { attachTo: document.body, props: { open: true, options, loadData, loadingIcon: <i>loading</i> } })
    await flush()
    await press('ArrowDown')
    expect(loadData).toHaveBeenCalledTimes(1)
    expect(query('.vc-cascader-menu-item-loading-icon i').textContent).toBe('loading')
    options[0].children = [{ label: 'A1', value: 'a1' }]
    await flush()
    expect(loadingIcons()).toEqual([])
    expect(getColumns()).toEqual([['A'], ['A1']])
    expect(texts('.vc-cascader-menu-item-expand-icon')).toEqual(['>'])
  })
})
