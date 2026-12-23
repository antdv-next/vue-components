import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, reactive, shallowRef } from 'vue'
import Cascader from '../src'
import { click, flush, getActivePaths, getAddress, getCell, getColumns, hover, query, queryAll, texts } from './shared'

let wrapper: any
async function mountCascader(props: Record<string, any> = {}, slots?: any) {
  wrapper = mount(Cascader as any, { attachTo: document.body, props: { options: getAddress(), ...props }, slots })
  await flush()
  return wrapper
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

const content = () => query('.vc-cascader-content').textContent
const isOpen = () => query('.vc-cascader').classList.contains('vc-cascader-open')

describe('cascader select', () => {
  it('goes through the columns, selects a leaf and closes', async () => {
    const onChange = vi.fn()
    const onPopupVisibleChange = vi.fn()
    await mountCascader({ onChange, onPopupVisibleChange, defaultOpen: true })
    expect(getColumns()).toEqual([['Fujian', 'Zhejiang', 'Beijing']])

    await click(getCell('zj'))
    await click(getCell('zj', 'hangzhou'))
    expect(getColumns()).toEqual([['Fujian', 'Zhejiang', 'Beijing'], ['Hangzhou', 'Ningbo'], ['Yuhang', 'Xihu']])
    expect(getActivePaths()).toEqual(['zj', 'zj/hangzhou'])
    expect(onChange).not.toHaveBeenCalled()

    await click(getCell('zj', 'hangzhou', 'xihu'))
    expect(onChange).toHaveBeenCalledTimes(1)
    const [value, selectedOptions] = onChange.mock.calls[0]
    expect(value).toEqual(['zj', 'hangzhou', 'xihu'])
    expect(selectedOptions.map((option: any) => option.label)).toEqual(['Zhejiang', 'Hangzhou', 'Xihu'])
    expect(content()).toBe('Zhejiang / Hangzhou / Xihu')
    expect(onPopupVisibleChange.mock.calls).toEqual([[false]])
    expect(isOpen()).toBe(false)
  })

  it('has roles, states and attributes on the options', async () => {
    await mountCascader({
      open: true,
      value: ['a', 'b'],
      options: [
        { 'label': 'A', 'value': 'a', 'aria-label': 'first', 'data-test': 1, 'other': 'x', 'children': [{ label: 'B', value: 'b', title: 'title of B' }] },
        { label: 'C', value: 'c', disabled: true },
      ],
    })
    expect(query('.vc-cascader-menu').getAttribute('role')).toBe('menu')
    const [a, c, b] = queryAll('.vc-cascader-menu-item')
    expect([a, c, b].map(node => node.className)).toEqual([
      'vc-cascader-menu-item vc-cascader-menu-item-expand vc-cascader-menu-item-active',
      'vc-cascader-menu-item vc-cascader-menu-item-disabled',
      'vc-cascader-menu-item vc-cascader-menu-item-active',
    ])
    expect(a.getAttributeNames()).toEqual(['aria-label', 'data-test', 'class', 'role', 'title', 'aria-checked', 'data-path-key'])
    expect([a, c, b].map(node => node.title)).toEqual(['A', 'C', 'title of B'])
    expect([a, c, b].map(node => node.getAttribute('aria-checked'))).toEqual(['false', 'false', 'true'])
    expect(a.getAttribute('role')).toBe('menuitemcheckbox')
    expect(a.querySelector('.vc-cascader-menu-item-expand-icon')!.textContent).toBe('>')
    expect(b.querySelector('.vc-cascader-menu-item-expand-icon')).toBe(null)
  })

  it('gets its first attribute after mounting', async () => {
    const attrs = shallowRef<Record<string, any>>({})
    const wrapper = mount(() => <Cascader options={getAddress()} {...attrs.value} />, { attachTo: document.body })
    await flush()
    attrs.value = { 'data-a': '1' }
    await flush()
    expect(query('.vc-cascader').dataset.a).toBe('1')
    wrapper.unmount()
  })

  it('keeps the opened path when `open` is released', async () => {
    await mountCascader({ open: false, value: ['bj', 'chaoyang'] })
    await wrapper.setProps({ open: true })
    await wrapper.setProps({ open: false })
    await click(getCell('zj'))
    expect(getActivePaths()).toEqual(['zj'])
    await wrapper.setProps({ open: undefined })
    await flush()
    expect(getActivePaths()).toEqual(['zj'])
  })

  it('opens the path of a value that is selected again', async () => {
    await mountCascader({ open: true, expandTrigger: 'hover', value: ['bj', 'chaoyang'] })
    await hover(getCell('bj', 'chaoyang'))
    expect(getActivePaths()).toEqual(['bj'])
    await click(getCell('bj', 'chaoyang'))
    expect(getActivePaths()).toEqual(['bj', 'bj/chaoyang'])
  })

  it('does not open or select what is disabled', async () => {
    const onChange = vi.fn()
    await mountCascader({ open: true, onChange })
    await click(getCell('fj'))
    await click(getCell('fj', 'fuzhou'))
    expect(getActivePaths()).toEqual(['fj'])
    expect(getColumns()).toHaveLength(2)

    // It closes, and starts from the value again
    await wrapper.setProps({ disabled: true })
    await click(getCell('zj'))
    expect(getActivePaths()).toEqual([])
    expect(queryAll('.vc-cascader-menu-item-disabled')).toHaveLength(3)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('selects every level with changeOnSelect, and closes on a double click', async () => {
    const onChange = vi.fn()
    const onPopupVisibleChange = vi.fn()
    await mountCascader({ defaultOpen: true, changeOnSelect: true, onChange, onPopupVisibleChange })
    await click(getCell('zj'))
    expect(content()).toBe('Zhejiang')
    await click(getCell('zj', 'hangzhou'))
    expect(content()).toBe('Zhejiang / Hangzhou')
    expect(onChange.mock.calls.map(([value]) => value)).toEqual([['zj'], ['zj', 'hangzhou']])
    expect(onPopupVisibleChange).not.toHaveBeenCalled()

    getCell('zj').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    await flush()
    expect(onPopupVisibleChange.mock.calls).toEqual([[false]])
  })

  it('opens the next column by hover, and selects by click', async () => {
    const onChange = vi.fn()
    await mountCascader({ defaultOpen: true, expandTrigger: 'hover', onChange })
    await hover(getCell('zj'))
    await hover(getCell('zj', 'hangzhou'))
    // A leaf is not part of the path
    await hover(getCell('zj', 'hangzhou', 'yuhang'))
    expect(getActivePaths()).toEqual(['zj', 'zj/hangzhou'])
    await hover(getCell('zj', 'ningbo'))
    expect(getActivePaths()).toEqual(['zj'])
    expect(getColumns()).toHaveLength(2)
    expect(onChange).not.toHaveBeenCalled()

    await click(getCell('zj', 'ningbo'))
    expect(onChange.mock.calls[0][0]).toEqual(['zj', 'ningbo'])
    expect(isOpen()).toBe(false)
  })

  it('closes after any level when both hover and changeOnSelect are set', async () => {
    const onChange = vi.fn()
    await mountCascader({ defaultOpen: true, expandTrigger: 'hover', changeOnSelect: true, onChange })
    await hover(getCell('zj'))
    await click(getCell('zj'))
    expect(onChange.mock.calls.map(([value]) => value)).toEqual([['zj']])
    expect(isOpen()).toBe(false)
  })

  it('reads the options by fieldNames', async () => {
    const onChange = vi.fn()
    const fieldNames = { label: 'name', value: 'code', children: 'items' }
    await mountCascader({
      open: true,
      fieldNames,
      onChange,
      options: [{ name: 'A', code: 'a', items: [{ name: 'A1', code: 1, label: 'not this' }] }],
    })
    await click(getCell('a'))
    expect(getColumns()).toEqual([['A'], ['A1']])
    await click(getCell('a', 1))
    expect(onChange.mock.calls[0][0]).toEqual(['a', 1])
    expect(content()).toBe('A / A1')

    await wrapper.setProps({ fieldNames: { ...fieldNames, label: 'code' }, value: ['a', 1] })
    await flush()
    expect(content()).toBe('a / 1')
    expect(getColumns()).toEqual([['a'], ['1']])
  })

  it('follows the value, and starts from it when it opens', async () => {
    await mountCascader({ value: ['zj', 'ningbo'], open: false })
    expect(content()).toBe('Zhejiang / Ningbo')
    await wrapper.setProps({ open: true })
    await flush()
    expect(getActivePaths()).toEqual(['zj', 'zj/ningbo'])

    await click(getCell('bj'))
    expect(getActivePaths()).toEqual(['bj'])
    await wrapper.setProps({ open: false })
    await flush()
    await wrapper.setProps({ open: true })
    await flush()
    expect(getActivePaths()).toEqual(['zj', 'zj/ningbo'])

    await wrapper.setProps({ value: ['bj', 'chaoyang'] })
    await flush()
    expect(content()).toBe('Beijing / Chaoyang')
    expect(getActivePaths()).toEqual(['bj', 'bj/chaoyang'])
    await wrapper.setProps({ value: undefined })
    await flush()
    expect(getActivePaths()).toEqual([])
    expect(queryAll('.vc-cascader-content-has-value')).toHaveLength(0)
  })

  it('shows values that are no options', async () => {
    await mountCascader({ value: ['zj', 'gone', 1] })
    expect(content()).toBe('Zhejiang / gone / 1')
  })

  it('updates with reactive options', async () => {
    const options = reactive(getAddress())
    await mountCascader({ options, open: true, value: ['bj', 'chaoyang'] })
    options[2].children.push({ label: 'Haidian', value: 'haidian' })
    options[2].children[0].label = 'Chaoyang next'
    options[0].disabled = true
    options.push({ label: 'New', value: 'new' })
    await flush()
    expect(getColumns()).toEqual([['Fujian', 'Zhejiang', 'Beijing', 'New'], ['Chaoyang next', 'Haidian']])
    expect(content()).toBe('Beijing / Chaoyang next')
    expect(getCell('fj').className).toContain('disabled')
  })

  it('shows the empty content', async () => {
    const onChange = vi.fn()
    await mountCascader({ open: true, options: [], notFoundContent: 'nothing', checkable: true, onChange })
    expect(getColumns()).toEqual([['nothing']])
    expect(query('.vc-cascader-menus').className).toContain('vc-cascader-menu-empty')
    expect(query('.vc-cascader-dropdown').className).toContain('vc-cascader-dropdown-empty')
    expect(queryAll('.vc-cascader-checkbox')).toHaveLength(0)
    await click(query('.vc-cascader-menu-item'))
    expect(onChange).not.toHaveBeenCalled()

    await wrapper.setProps({ notFoundContent: h('b', 'node'), optionRender: () => 'not for this' })
    await flush()
    expect(texts('.vc-cascader-menu-item b')).toEqual(['node'])
    await wrapper.setProps({ options: getAddress(), optionRender: undefined })
    await flush()
    expect(getColumns()).toEqual([['Fujian', 'Zhejiang', 'Beijing']])
  })
})

describe('cascader selector', () => {
  it('passes attributes and exposes its methods', async () => {
    const cascader = shallowRef<any>()
    const attrs = shallowRef<Record<string, any>>({ 'class': 'mine', 'data-a': '1' })
    const onKeyDown = vi.fn()
    wrapper = mount(() => (
      <Cascader ref={cascader} id="my-id" className="own" style={{ color: 'red' }} options={getAddress()} onKeyDown={onKeyDown} {...attrs.value} />
    ), { attachTo: document.body })
    await flush()
    const root = query('.vc-cascader')
    expect(root.className).toContain('mine')
    expect(root.className).toContain('own')
    expect(root.dataset.a).toBe('1')
    expect(root.style.color).toBe('red')
    expect(query('input').id).toBe('my-id')

    attrs.value = { 'data-b': '2' }
    await flush()
    expect(root.className).not.toContain('mine')
    expect(root.dataset.a).toBe(undefined)
    expect(root.dataset.b).toBe('2')

    cascader.value.focus()
    expect(document.activeElement).toBe(query('input'))
    query('input').dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }))
    expect(onKeyDown).toHaveBeenCalledTimes(1)
    cascader.value.blur()
    expect(document.activeElement).toBe(document.body)
    expect(cascader.value.nativeElement).toBe(root)
  })

  it('has classNames and styles for the parts', async () => {
    await mountCascader({
      open: true,
      value: ['bj', 'chaoyang'],
      prefix: 'P',
      popupClassName: 'my-popup',
      popupStyle: { color: 'red' },
      popupPrefixCls: 'other',
      popupMenuColumnStyle: { width: '100px', height: '20px' },
      classNames: { prefix: 'c-prefix', content: 'c-content', popup: { list: 'c-list', listItem: 'c-item' } },
      styles: { prefix: { color: 'blue' }, popup: { list: { color: 'green' }, listItem: { height: '30px' } } },
    })
    expect(query('.vc-cascader-prefix').className).toContain('c-prefix')
    expect(query('.vc-cascader-prefix').style.color).toBe('blue')
    expect(query('.vc-cascader-content').className).toContain('c-content')
    const popup = query('.my-popup')
    expect(popup.style.color).toBe('red')
    expect(popup.style.minWidth).toBe('auto')
    expect(queryAll('.other-menus > .other-menu.c-list')).toHaveLength(2)
    expect(query('.other-menu').style.color).toBe('green')
    const item = query('.other-menu-item')
    expect(item.className).toContain('c-item')
    expect([item.style.width, item.style.height]).toEqual(['100px', '30px'])

    await wrapper.setProps({ popupMenuColumnStyle: { width: '80px' }, classNames: undefined, styles: undefined })
    await flush()
    expect([item.style.width, item.style.height]).toEqual(['80px', ''])
    expect(item.className).toBe('other-menu-item other-menu-item-expand')
  })

  it('has a direction', async () => {
    await mountCascader({ open: true, direction: 'rtl' })
    expect(query('.vc-cascader-menus').className).toContain('vc-cascader-rtl')
  })

  it('opens by an element of the user', async () => {
    const onPopupVisibleChange = vi.fn()
    const onChange = vi.fn()
    const text = shallowRef('Trigger')
    wrapper = mount(() => (
      <Cascader options={getAddress()} data-a="1" class="outer" onChange={onChange} onPopupVisibleChange={onPopupVisibleChange}>
        <button type="button" class="mine">{text.value}</button>
      </Cascader>
    ), { attachTo: document.body })
    await flush()
    const button = query('button.mine')
    expect(query('.vc-cascader')).toBe(null)
    expect(button.dataset.a).toBe('1')
    expect(button.className).toContain('outer')

    await click(button)
    expect(onPopupVisibleChange.mock.calls).toEqual([[true]])
    await click(getCell('bj'))
    await click(getCell('bj', 'chaoyang'))
    expect(onChange.mock.calls[0][0]).toEqual(['bj', 'chaoyang'])
    text.value = 'Next'
    await flush()
    expect(texts('button.mine')).toEqual(['Next'])
    expect(query('button.mine')).toBe(button)
  })

  it('opens by a component of the user, and focuses it', async () => {
    const focus = vi.fn()
    const Field = defineComponent({
      setup(_, { expose }) {
        expose({ focus })
        return () => <button type="button" class="field">field</button>
      },
    })
    const cascader = shallowRef<any>()
    const custom = shallowRef(true)
    wrapper = mount(() => (
      <Cascader ref={cascader} options={getAddress()} v-slots={custom.value ? { default: () => <Field /> } : {}} />
    ), { attachTo: document.body })
    await flush()
    await click(query('.field'))
    expect(getColumns()).toHaveLength(1)
    cascader.value.focus()
    expect(focus).toHaveBeenCalledTimes(1)

    custom.value = false
    await flush()
    expect(query('.field')).toBe(null)
    expect(query('.vc-cascader input')).toBeTruthy()
    custom.value = true
    await flush()
    expect(query('.vc-cascader')).toBe(null)
    expect(texts('.field')).toEqual(['field'])
  })

  it('follows a parent value that only changes its type', async () => {
    const onChange = vi.fn()
    const children = [{ label: 'Child', value: 'child' }]
    await mountCascader({ onChange, open: true, options: [{ label: 'Parent', value: 1, children }], value: [1, 'child'] })
    await wrapper.setProps({ value: ['1', 'child'], options: [{ label: 'Parent', value: '1', children }] })
    await flush()
    await click(getCell('1', 'child'))
    expect(onChange.mock.lastCall![0]).toEqual(['1', 'child'])
  })

  it('wraps the popup', async () => {
    await mountCascader({ open: true, popupRender: (menus: any) => menus })
    expect(getColumns()).toHaveLength(1)
    await click(getCell('zj'))
    expect(getColumns()).toHaveLength(2)
  })
})
