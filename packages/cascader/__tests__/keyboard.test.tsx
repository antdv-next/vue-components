import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Cascader from '../src'
import { click, flush, getActivePaths, getAddress, getCell, press, query, queryAll, type } from './shared'

let wrapper: any
async function mountCascader(props: Record<string, any> = {}) {
  wrapper = mount(Cascader as any, { attachTo: document.body, props: { options: getAddress(), ...props } })
  await flush()
  return wrapper
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

const isOpen = () => query('.vc-cascader').classList.contains('vc-cascader-open')
const active = () => getActivePaths().at(-1)

describe('cascader keyboard', () => {
  it('opens, walks through the options and selects', async () => {
    const onChange = vi.fn()
    await mountCascader({ onChange })
    await press('Enter')
    expect(isOpen()).toBe(true)
    expect(getActivePaths()).toEqual([])
    await press('ArrowDown')
    expect(active()).toBe('fj')
    await press('ArrowUp')
    expect(active()).toBe('bj')
    await press('ArrowUp', 'ArrowRight')
    expect(getActivePaths()).toEqual(['zj', 'zj/hangzhou'])
    await press('ArrowRight', 'ArrowDown')
    expect(active()).toBe('zj/hangzhou/xihu')
    // No children, so it stays
    await press('ArrowRight')
    expect(active()).toBe('zj/hangzhou/xihu')
    // A parent is no value
    await press('ArrowLeft', 'Enter')
    expect(onChange).not.toHaveBeenCalled()
    await press('ArrowDown', 'Enter')
    expect(onChange.mock.calls[0][0]).toEqual(['zj', 'ningbo'])
    expect(isOpen()).toBe(false)
  })

  it('passes over disabled options', async () => {
    await mountCascader({ open: true })
    await press('ArrowDown', 'ArrowRight', 'ArrowDown')
    expect(active()).toBe('fj/xiamen')
  })

  it.each(['ArrowLeft', 'Backspace', 'Escape'] as const)('goes back and closes by %s', async (key) => {
    const onPopupVisibleChange = vi.fn()
    await mountCascader({ defaultOpen: true, value: ['bj', 'chaoyang'], onPopupVisibleChange })
    if (key !== 'Escape') {
      await press(key)
      expect(getActivePaths()).toEqual(['bj'])
      expect(isOpen()).toBe(true)
    }
    await press(key)
    expect(isOpen()).toBe(false)
    expect(onPopupVisibleChange.mock.calls).toEqual([[false]])
  })

  it('goes the other way in rtl', async () => {
    await mountCascader({ open: true, direction: 'rtl' })
    await press('ArrowDown', 'ArrowLeft')
    expect(active()).toBe('fj/xiamen')
    await press('ArrowRight')
    expect(active()).toBe('fj')
  })

  it('selects and closes at any level with changeOnSelect', async () => {
    const onChange = vi.fn()
    await mountCascader({ defaultOpen: true, changeOnSelect: true, onChange })
    await press('ArrowDown', 'Enter')
    expect(onChange.mock.calls.map(([value]) => value)).toEqual([['fj']])
    expect(isOpen()).toBe(false)
  })

  it('checks by enter', async () => {
    const onChange = vi.fn()
    await mountCascader({ open: true, checkable: true, onChange })
    await press('ArrowDown', 'ArrowRight', 'Enter')
    expect(onChange.mock.lastCall![0]).toEqual([['fj']])
    await press('Enter')
    expect(onChange.mock.lastCall![0]).toEqual([])
  })

  it('selects a result of the search', async () => {
    const onChange = vi.fn()
    await mountCascader({ showSearch: true, onChange })
    await type('h')
    expect(isOpen()).toBe(true)
    const count = queryAll('.vc-cascader-menu-item').length
    expect(count).toBeGreaterThan(2)
    await press('ArrowDown')
    // The first one is disabled
    expect(query('.vc-cascader-menu-item-active')).toBe(queryAll('.vc-cascader-menu-item')[1])
    await press('ArrowDown')
    const second = query('.vc-cascader-menu-item-active')
    expect(second).toBe(queryAll('.vc-cascader-menu-item')[2])
    // These are for the text
    await press('ArrowLeft', 'ArrowRight', 'Backspace')
    expect(query('.vc-cascader-menu-item-active')).toBe(second)
    const label = second.textContent
    await press('Enter')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(query('.vc-cascader-content').textContent).toBe(label)
  })
})

describe('cascader scroll', () => {
  const { scrollTo } = HTMLElement.prototype
  let scrolled: string[]

  // Rows of 10px in a list of 25px
  beforeEach(() => {
    scrolled = []
    HTMLElement.prototype.scrollTo = function (this: HTMLElement, { top }: any) {
      this.scrollTop = top
      scrolled.push(`${queryAll('.vc-cascader-menu').indexOf(this)}:${top}`)
    } as any
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
      return this.tagName === 'LI' ? [...this.parentElement!.children].indexOf(this) * 10 : 0
    })
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.tagName === 'LI' ? 10 : 25
    })
  })

  afterEach(() => {
    HTMLElement.prototype.scrollTo = scrollTo
    vi.restoreAllMocks()
  })

  const getOptions = () => Array.from({ length: 10 }, (_, i) => ({
    label: `${i}`,
    value: i,
    children: Array.from({ length: 10 }, (_, j) => ({ label: `${i}-${j}`, value: `"${j}` })),
  }))

  it('shows the active items, by the keyboard too', async () => {
    await mountCascader({ options: getOptions(), open: true, value: [5, '"7'] })
    const getScrolled = () => [...new Set(scrolled.splice(0))].sort()
    expect(getScrolled()).toEqual([])
    await press('ArrowDown')
    expect(getScrolled()).toEqual(['0:35', '1:65'])
    await press('ArrowUp')
    expect(getScrolled()).toEqual([])
    await press('ArrowUp', 'ArrowUp')
    expect(getScrolled()).toEqual(['1:50', '1:60'])
    expect(getActivePaths().at(-1)).toBe('5/"5')

    await click(getCell(0))
    expect(getScrolled()).toEqual(['0:0'])
  })
})
