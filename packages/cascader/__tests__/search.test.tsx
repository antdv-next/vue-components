import { resetWarned } from '@v-c/util/dist/warning'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Cascader from '../src'
import { click, flush, getAddress, press, query, queryAll, texts, type } from './shared'

let wrapper: any
async function mountCascader(props: Record<string, any> = {}) {
  wrapper = mount(Cascader as any, { attachTo: document.body, props: { options: getAddress(), showSearch: true, ...props } })
  await flush()
  return wrapper
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

const labels = () => texts('.vc-cascader-menu-item-content')
const input = () => query<HTMLInputElement>('input')

describe('cascader search', () => {
  it('selects a result, and starts over', async () => {
    const onChange = vi.fn()
    const onSearch = vi.fn()
    await mountCascader({ onChange, onSearch })
    await type('ZHO')
    expect(queryAll('.vc-cascader-menu')).toHaveLength(1)
    expect(labels()).toEqual(['Fujian / Fuzhou / Mawei', 'Zhejiang / Hangzhou / Yuhang', 'Zhejiang / Hangzhou / Xihu'])
    expect(queryAll('.vc-cascader-menu-item').map(item => item.title)).toEqual(labels())
    // By an option above it
    expect(queryAll('.vc-cascader-menu-item')[0].className).toContain('disabled')
    await click(queryAll('.vc-cascader-menu-item')[0])
    expect(onChange).not.toHaveBeenCalled()

    await click(queryAll('.vc-cascader-menu-item')[2])
    expect(onChange.mock.calls[0][0]).toEqual(['zj', 'hangzhou', 'xihu'])
    expect(onChange.mock.calls[0][1].map((option: any) => option.label)).toEqual(['Zhejiang', 'Hangzhou', 'Xihu'])
    expect(input().value).toBe('')
    expect(query('.vc-cascader-content').textContent).toBe('Zhejiang / Hangzhou / Xihu')
    // The results stay while it closes
    expect(labels()).toHaveLength(3)
    expect(onSearch.mock.calls).toEqual([['ZHO']])
    await press('Enter')
    expect(queryAll('.vc-cascader-menu')).toHaveLength(3)
  })

  it('finds parents if they can be selected', async () => {
    await mountCascader({ changeOnSelect: true })
    await type('hangzhou')
    expect(labels()).toEqual(['Zhejiang / Hangzhou', 'Zhejiang / Hangzhou / Yuhang', 'Zhejiang / Hangzhou / Xihu'])
  })

  it('has filter, render, sort and limit', async () => {
    const options = getAddress()
    const filter = vi.fn((search: string, path: any[]) => path.at(-1).value.startsWith(search))
    const render = vi.fn((search: string, path: any[]) => <b>{`${search}: ${path.at(-1).label}`}</b>)
    const sort = vi.fn((a: any[], b: any[]) => a.at(-1).value < b.at(-1).value ? -1 : 1)
    await mountCascader({ options, showSearch: { filter, render, sort, limit: 2 } })
    await type('x')
    expect(filter.mock.calls[0]).toEqual(['x', [options[0], options[0].children[0]], { label: 'label' }])
    expect(render.mock.calls[0]).toEqual(['x', [options[0], options[0].children[0]], 'vc-cascader', { label: 'label', value: 'value', key: 'value', children: 'children' }])
    expect((sort.mock.calls[0] as any[]).slice(2)).toEqual(['x', { label: 'label', value: 'value', key: 'value', children: 'children' }])
    expect(texts('.vc-cascader-menu-item-content b')).toEqual(['x: Xiamen', 'x: Xihu'])

    await wrapper.setProps({ showSearch: { filter: () => true, render, limit: 1 } })
    await flush()
    expect(texts('.vc-cascader-menu-item-content b')).toEqual(['x: Xiamen'])
    await wrapper.setProps({ showSearch: { filter: () => true, limit: false } })
    await flush()
    expect(labels()).toHaveLength(6)
  })

  it('warns about a wrong limit, and shows all', async () => {
    resetWarned()
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const options = Array.from({ length: 60 }, (_, i) => ({ label: `o${i}`, value: i }))
    await mountCascader({ options })
    await type('o')
    expect(labels()).toHaveLength(50)
    await wrapper.setProps({ showSearch: { limit: 0 } })
    await flush()
    expect(labels()).toHaveLength(60)
    expect(error.mock.calls.join()).toContain('\'limit\' of showSearch should be positive number or false.')
    error.mockRestore()
  })

  it('can be controlled', async () => {
    const onSearch = vi.fn()
    await mountCascader({ open: true, showSearch: { searchValue: 'ning', onSearch } })
    expect(labels()).toEqual(['Zhejiang / Ningbo'])
    expect(input().value).toBe('ning')
    await type('ningb')
    expect(onSearch.mock.calls).toEqual([['ningb']])
    await wrapper.setProps({ showSearch: { searchValue: 'chao', onSearch } })
    await flush()
    expect(labels()).toEqual(['Beijing / Chaoyang'])
    expect(input().value).toBe('chao')
    await wrapper.setProps({ showSearch: { onSearch } })
    await flush()
    expect(input().value).toBe('')
    expect(labels()).toEqual(['Fujian', 'Zhejiang', 'Beijing'])
    await type('xia')
    expect(labels()).toEqual(['Fujian / Xiamen'])
  })

  it('is empty without a result, and then does not open', async () => {
    const onPopupVisibleChange = vi.fn()
    await mountCascader({ notFoundContent: null, onPopupVisibleChange })
    await type('nothing')
    expect(query('.vc-cascader').className).not.toContain('vc-cascader-open')
    await type('ning')
    expect(query('.vc-cascader').className).toContain('vc-cascader-open')
    expect(labels()).toEqual(['Zhejiang / Ningbo'])
  })

  it('matches the width of the input for results', async () => {
    await mountCascader({ open: true })
    const popup = query('.vc-cascader-dropdown')
    expect(popup.style.minWidth).toBe('auto')
    await type('ning')
    expect(popup.style.minWidth).not.toBe('auto')
    await wrapper.setProps({ showSearch: { matchInputWidth: false } })
    await flush()
    expect(popup.style.minWidth).toBe('auto')
  })

  it('does not load while it searches', async () => {
    const loadData = vi.fn()
    await mountCascader({ open: true, changeOnSelect: true, loadData, options: [{ label: 'A', value: 'a', isLeaf: false }] })
    await type('a')
    await click(query('.vc-cascader-menu-item'))
    expect(loadData).not.toHaveBeenCalled()
  })
})
