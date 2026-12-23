import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, reactive } from 'vue'
import Cascader, { Panel } from '../src'
import { click, flush, getActivePaths, getAddress, getCell, getColumns, hover, query, queryAll, texts } from './shared'

let wrapper: any
async function mountPanel(props: Record<string, any> = {}) {
  wrapper = mount(Panel as any, { attachTo: document.body, props: { options: getAddress(), ...props } })
  await flush()
  return wrapper
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

describe('cascader.Panel', () => {
  it('is on the component too', () => {
    expect(Cascader.Panel).toBe(Panel)
  })

  it('selects, and follows the value', async () => {
    const onChange = vi.fn()
    await mountPanel({ onChange, defaultValue: ['bj', 'chaoyang'] })
    expect(getActivePaths()).toEqual(['bj', 'bj/chaoyang'])
    await click(getCell('zj'))
    expect(getColumns()).toEqual([['Fujian', 'Zhejiang', 'Beijing'], ['Hangzhou', 'Ningbo']])
    expect(onChange).not.toHaveBeenCalled()
    await click(getCell('zj', 'ningbo'))
    expect(onChange.mock.calls[0][0]).toEqual(['zj', 'ningbo'])
    expect(onChange.mock.calls[0][1].map((option: any) => option.label)).toEqual(['Zhejiang', 'Ningbo'])
    expect(getActivePaths()).toEqual(['zj', 'zj/ningbo'])

    await wrapper.setProps({ value: ['fj', 'xiamen'] })
    await flush()
    expect(getActivePaths()).toEqual(['fj', 'fj/xiamen'])
  })

  it('checks several, with their parents', async () => {
    const onChange = vi.fn()
    await mountPanel({ checkable: true, onChange })
    await click(getCell('zj'))
    await click(getCell('zj', 'ningbo').querySelector('.vc-cascader-checkbox')!)
    expect(onChange.mock.lastCall![0]).toEqual([['zj', 'ningbo']])
    expect(queryAll('.vc-cascader-checkbox-indeterminate')).toEqual([getCell('zj').querySelector('.vc-cascader-checkbox')])
    await click(getCell('zj', 'hangzhou').querySelector('.vc-cascader-checkbox')!)
    expect(onChange.mock.lastCall![0]).toEqual([['zj']])
    expect(queryAll('.vc-cascader-checkbox-checked')).toHaveLength(3)
    // A leaf goes by its row as well
    await click(getCell('zj', 'ningbo'))
    expect(onChange.mock.lastCall![0]).toEqual([['zj', 'hangzhou']])
  })

  it('opens by hover, and selects any level', async () => {
    const onChange = vi.fn()
    await mountPanel({ expandTrigger: 'hover', changeOnSelect: true, onChange })
    await hover(getCell('zj'))
    expect(getColumns()).toHaveLength(2)
    await click(getCell('zj'))
    expect(onChange.mock.calls[0][0]).toEqual(['zj'])
  })

  it('can be disabled', async () => {
    const onChange = vi.fn()
    await mountPanel({ disabled: true, onChange, defaultValue: ['bj'], changeOnSelect: true })
    expect(queryAll('.vc-cascader-menu-item-disabled')).toHaveLength(4)
    await click(getCell('zj'))
    await click(getCell('bj', 'chaoyang'))
    expect(getActivePaths()).toEqual(['bj'])
    expect(onChange).not.toHaveBeenCalled()
  })

  it('has classes, styles and attributes', async () => {
    await mountPanel({ 'className': 'own', 'class': 'outer', 'style': { color: 'red' }, 'direction': 'rtl', 'prefixCls': 'x', 'data-a': '1' })
    const root = query('.x-panel')
    expect(root.className).toBe('x-panel x-panel-rtl own outer')
    expect(root.style.color).toBe('red')
    expect(root.dataset.a).toBe('1')
    expect(root.getAttributeNames()).toEqual(['class', 'style', 'data-a'])
    expect(query('.x-menus').className).toContain('x-rtl')
  })

  it.each([
    ['undefined', undefined, 'Not Found'],
    ['null', null, 'Not Found'],
    ['text', 'nothing', 'nothing'],
    ['a node', () => h('b', 'node'), 'node'],
  ])('is empty, with %s as the content', async (_, content: any, expected) => {
    await mountPanel({ options: [], notFoundContent: typeof content === 'function' ? content() : content })
    const root = query('.vc-cascader-panel')
    expect(root.className).toBe('vc-cascader-panel vc-cascader-panel-empty')
    expect(root.textContent).toBe(expected)
    await wrapper.setProps({ options: getAddress() })
    await flush()
    expect(root.className).toBe('vc-cascader-panel')
    expect(getColumns()).toHaveLength(1)
    await wrapper.setProps({ options: undefined })
    await flush()
    expect(root.textContent).toBe(expected)
  })

  it('renders custom content', async () => {
    await mountPanel({
      defaultValue: ['bj'],
      optionRender: (option: any) => <i>{`${option.label}!`}</i>,
      expandIcon: <b>more</b>,
    })
    expect(texts('.vc-cascader-menu-item-content i')).toEqual(['Fujian!', 'Zhejiang!', 'Beijing!', 'Chaoyang!'])
    expect(texts('.vc-cascader-menu-item-expand-icon b')).toEqual(['more', 'more', 'more'])
  })

  it('checks what was added to reactive options', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const onChange = vi.fn()
    const options = reactive(getAddress())
    await mountPanel({ checkable: true, options, onChange, defaultValue: [['bj', 'chaoyang']] })
    await click(getCell('bj'))
    options[2].children.push({ label: 'Haidian', value: 'haidian' })
    await nextTick()
    await flush()
    await click(getCell('bj', 'haidian'))
    expect(onChange.mock.lastCall![0]).toEqual([['bj']])
    // Nothing about keys that are missing in the tree
    expect(error).not.toHaveBeenCalled()
    error.mockRestore()
  })
})
