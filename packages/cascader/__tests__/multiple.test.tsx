import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Cascader, { SHOW_CHILD, SHOW_PARENT } from '../src'
import { click, flush, getActivePaths, getAddress, getCell, press, query, queryAll, texts, type } from './shared'

let wrapper: any
async function mountCascader(props: Record<string, any> = {}) {
  wrapper = mount(Cascader as any, { attachTo: document.body, props: { options: getAddress(), checkable: true, open: true, ...props } })
  await flush()
  return wrapper
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

const tags = () => texts('.vc-cascader-selection-item-content')
const getCheckbox = (...path: string[]) => getCell(...path).querySelector<HTMLElement>('.vc-cascader-checkbox')!

describe('cascader checkable', () => {
  it('checks children with their parent, and rolls them up', async () => {
    const onChange = vi.fn()
    await mountCascader({ onChange })
    expect(query('.vc-cascader').className).toContain('vc-cascader-multiple')
    await click(getCheckbox('zj'))
    expect(onChange.mock.lastCall![0]).toEqual([['zj']])
    expect(onChange.mock.lastCall![1].map((path: any[]) => path.map(option => option.label))).toEqual([['Zhejiang']])
    expect(tags()).toEqual(['Zhejiang'])
    // The checkbox does not open the next column
    expect(getActivePaths()).toEqual([])

    await click(getCell('zj'))
    expect(queryAll('.vc-cascader-checkbox-checked')).toHaveLength(3)
    await click(getCheckbox('zj', 'ningbo'))
    expect(onChange.mock.lastCall![0]).toEqual([['zj', 'hangzhou']])
    expect(getCheckbox('zj').className).toBe('vc-cascader-checkbox vc-cascader-checkbox-indeterminate')
    expect(tags()).toEqual(['Hangzhou'])
    await click(getCheckbox('zj'))
    expect(onChange.mock.lastCall![0]).toEqual([['zj']])
    await click(getCheckbox('zj'))
    expect(onChange.mock.lastCall![0]).toEqual([])
    expect(tags()).toEqual([])
    expect(query('.vc-cascader').className).toContain('vc-cascader-open')
  })

  it('checks a leaf by its row, and no other', async () => {
    const onChange = vi.fn()
    await mountCascader({ onChange })
    await click(getCell('bj'))
    expect(onChange).not.toHaveBeenCalled()
    await click(getCell('bj', 'chaoyang'))
    expect(onChange.mock.lastCall![0]).toEqual([['bj']])
  })

  it('shows parents or children', async () => {
    await mountCascader({ value: [['zj', 'hangzhou', 'yuhang'], ['zj', 'hangzhou', 'xihu'], ['zj', 'ningbo']], showCheckedStrategy: SHOW_PARENT })
    expect(tags()).toEqual(['Zhejiang'])
    await wrapper.setProps({ showCheckedStrategy: SHOW_CHILD })
    await flush()
    expect(tags().sort()).toEqual(['Ningbo', 'Xihu', 'Yuhang'])
  })

  it('removes tags, also one without an option', async () => {
    const onChange = vi.fn()
    await mountCascader({ onChange, defaultValue: [['zj', 'ningbo'], ['gone'], ['zj', 'hangzhou', 'xihu']] })
    const [gone, ...others] = tags()
    expect(gone).toBe('gone')
    expect(others.sort()).toEqual(['Ningbo', 'Xihu'])
    await click(queryAll('.vc-cascader-selection-item-remove')[0])
    expect(onChange.mock.lastCall![0].map((path: string[]) => path.at(-1)).sort()).toEqual(['ningbo', 'xihu'])
    const last = queryAll('.vc-cascader-selection-item-content').at(-1)!.textContent
    await press('Backspace')
    expect(onChange.mock.lastCall![0].map((path: string[]) => path.at(-1))).toEqual([last === 'Ningbo' ? 'xihu' : 'ningbo'])
  })

  it('leaves out what cannot be checked', async () => {
    const onChange = vi.fn()
    const options = [{ label: 'A', value: 'a', children: [
      { label: 'A1', value: 'a1', disableCheckbox: true },
      { label: 'A2', value: 'a2', disabled: true },
      { label: 'A3', value: 'a3' },
    ] }]
    await mountCascader({ options, onChange })
    await click(getCell('a'))
    expect(getCheckbox('a', 'a1').className).toContain('disabled')
    expect(getCheckbox('a', 'a2').className).toContain('disabled')
    await click(getCheckbox('a', 'a1'))
    await click(getCell('a', 'a1'))
    await click(getCheckbox('a', 'a2'))
    expect(onChange).not.toHaveBeenCalled()
    await click(getCheckbox('a', 'a3'))
    expect(onChange.mock.lastCall![0]).toEqual([['a']])
    expect(queryAll('.vc-cascader-checkbox-checked')).toHaveLength(2)
  })

  it('checks each on its own with checkStrictly', async () => {
    const onChange = vi.fn()
    await mountCascader({ checkStrictly: true, onChange })
    await click(getCheckbox('zj'))
    await click(getCell('zj'))
    expect(queryAll('.vc-cascader-checkbox-checked')).toHaveLength(1)
    await click(getCheckbox('zj', 'hangzhou'))
    expect(onChange.mock.lastCall![0]).toEqual([['zj'], ['zj', 'hangzhou']])
    expect(tags()).toEqual(['Zhejiang', 'Hangzhou'])
    expect(queryAll('.vc-cascader-checkbox-indeterminate')).toHaveLength(0)
    await click(getCheckbox('zj'))
    expect(onChange.mock.lastCall![0]).toEqual([['zj', 'hangzhou']])
  })

  it('takes a node as the checkbox', async () => {
    await mountCascader({ checkable: <i class="inner" /> })
    expect(queryAll('.vc-cascader-checkbox > .inner')).toHaveLength(3)
    await click(getCheckbox('bj'))
    expect(tags()).toEqual(['Beijing'])
    expect(queryAll('.vc-cascader-checkbox > .inner')).toHaveLength(3)
    await wrapper.setProps({ checkable: false })
    await flush()
    expect(queryAll('.vc-cascader-checkbox')).toHaveLength(0)
  })

  it('keeps the search with autoClearSearchValue', async () => {
    const onSearch = vi.fn()
    await mountCascader({ showSearch: { onSearch, autoClearSearchValue: false } })
    await type('ning')
    await click(query('.vc-cascader-menu-item'))
    expect(tags()).toEqual(['Ningbo'])
    expect(query<HTMLInputElement>('input').value).toBe('ning')
    await wrapper.setProps({ showSearch: { onSearch } })
    await type('yuh')
    await click(query('.vc-cascader-menu-item .vc-cascader-checkbox'))
    expect(query<HTMLInputElement>('input').value).toBe('')
    expect(onSearch.mock.calls).toEqual([['ning'], ['yuh']])
  })

  it('limits the tags', async () => {
    await mountCascader({ value: [['fj'], ['bj'], ['zj']], maxTagCount: 1, maxTagPlaceholder: (omitted: any[]) => `${omitted.length} more` })
    expect(tags()).toEqual(['Fujian', '2 more'])
  })
})
