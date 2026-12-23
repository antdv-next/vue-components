import createNode from '@v-c/util/dist/createNode'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Select, { Option } from '../../src'
import BaseHost from './BaseHost.vue'
import Field from './Field.vue'
import Host from './Host.vue'

const options = ['a', 'b', 'c'].map(value => ({ value, label: `Label ${value}` }))
const mountSelect = (props: Record<string, any> = {}, slots?: any) => mountVapor(Select, { options, virtual: false, ...props }, slots)

const query = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const queryAll = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]
const texts = (selector: string) => queryAll(selector).map(node => node.textContent)
const labels = () => texts('.vc-select-item-option-content')

const fire = (element: Element, type: string) => element.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }))
async function flush() {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, 1))
  await nextTick()
}
async function press(key: string, keyCode: number, selector = 'input') {
  query(selector).dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, which: keyCode, bubbles: true, cancelable: true } as any))
  query(selector).dispatchEvent(new KeyboardEvent('keyup', { key, keyCode, which: keyCode, bubbles: true, cancelable: true } as any))
  await flush()
}
async function type(value: string, selector = 'input') {
  query<HTMLInputElement>(selector).value = value
  query(selector).dispatchEvent(new Event('input', { bubbles: true }))
  await flush()
}
function element(tag: string, text: string) {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}

afterEach(() => vi.restoreAllMocks())

describe('select in a plain Vapor app', () => {
  it('opens, selects by mouse and keyboard, and closes', async () => {
    const onChange = vi.fn()
    const onPopupVisibleChange = vi.fn()
    mountSelect({ onChange, onPopupVisibleChange, placeholder: 'pick' })
    expect(query('.vc-select-placeholder').textContent).toBe('pick')

    fire(query('.vc-select'), 'mousedown')
    await flush()
    expect(query('.vc-select').className).toContain('vc-select-open')
    expect(document.activeElement).toBe(query('input'))
    expect(labels()).toEqual(['Label a', 'Label b', 'Label c'])

    queryAll('.vc-select-item-option')[1].click()
    await flush()
    expect(onChange.mock.calls[0]).toEqual(['b', options[1]])
    expect(query('.vc-select-content').textContent).toBe('Label b')
    expect(query('.vc-select').className).not.toContain('vc-select-open')

    await press('Enter', 13)
    expect(query('.vc-select').className).toContain('vc-select-open')
    await press('ArrowDown', 40)
    expect(query('.vc-select-item-option-active').textContent).toContain('Label c')
    await press('Enter', 13)
    expect(onChange.mock.calls[1][0]).toBe('c')
    expect(onPopupVisibleChange.mock.calls).toEqual([[true], [false], [true], [false]])
  })

  it('filters by the search, and starts over once closed', async () => {
    const onSearch = vi.fn()
    mountSelect({ showSearch: { optionFilterProp: 'label' }, onSearch })
    await type('Label b')
    expect(onSearch).toHaveBeenCalledWith('Label b')
    expect(labels()).toEqual(['Label b'])
    await press('Escape', 27)
    expect(query<HTMLInputElement>('input').value).toBe('')
    expect(onSearch).toHaveBeenLastCalledWith('')
  })

  it('takes tags, splits them, and removes the last one', async () => {
    const onChange = vi.fn()
    mountSelect({ mode: 'tags', tokenSeparators: [','], onChange })
    const tags = () => texts('.vc-select-selection-item-content')
    await type('x,y')
    expect(tags()).toEqual(['x', 'y'])
    expect(query<HTMLInputElement>('input').value).toBe('')
    await type('z')
    await press('Enter', 13)
    expect(tags()).toEqual(['x', 'y', 'z'])
    // The same press that emptied the input must not remove a tag as well
    await new Promise(resolve => setTimeout(resolve, 300))
    await press('Backspace', 8)
    expect(tags()).toEqual(['x', 'y'])
    expect(onChange).toHaveBeenLastCalledWith(['x', 'y'], expect.anything())
  })

  it('updates in place, from the options too', async () => {
    const { state, instance, host } = mountVapor(Host, { show: true })
    const root = query('.vc-select')
    const input = query('input')
    const tag = query('.vc-select-selection-item')
    expect(tag.textContent).toBe('A×')

    instance.value = ['a', 'b']
    await flush()
    expect(texts('.vc-select-selection-item-content')).toEqual(['A', 'B'])
    instance.options[0].label = 'AA'
    await flush()
    expect(texts('.vc-select-selection-item-content')).toEqual(['AA', 'B'])
    expect([query('.vc-select'), query('input'), query('.vc-select-selection-item')]).toEqual([root, input, tag])

    query('.vc-select-selection-item-remove').click()
    await flush()
    expect(instance.value).toEqual(['b'])
    query('.vc-select-clear').click()
    await flush()
    expect(instance.value).toEqual([])
    expect(instance.cleared).toBe(1)
    expect(query('.vc-select-clear')).toBe(null)

    instance.select.focus()
    expect(document.activeElement).toBe(input)
    instance.select.blur()
    expect(document.activeElement).toBe(document.body)

    state.show = false
    await flush()
    expect(host.textContent).toBe('')
    expect(queryAll('.vc-select, .vc-select-dropdown')).toEqual([])
  })

  it('shows text, DOM nodes and components of render functions', async () => {
    const { state } = mountSelect({
      mode: 'multiple',
      open: true,
      value: ['a', 'b', 'c'],
      maxTagCount: 2,
      prefix: element('b', 'prefix'),
      suffix: ({ open }: any) => `open ${open}`,
      removeIcon: () => element('i', 'x'),
      maxTagPlaceholder: (omitted: any[]) => element('u', `${omitted.length} more`),
      labelRender: ({ value }: any) => element('s', value),
      optionRender: (option: any, { index }: any) => [index, element('em', option.value)],
      menuItemSelectedIcon: ({ isSelected }: any) => isSelected ? 'on' : 'off',
      popupRender: (menu: any) => [element('header', 'top'), menu],
    })
    await flush()
    expect(query('.vc-select-prefix b').textContent).toBe('prefix')
    expect(query('.vc-select-suffix').textContent).toBe('open true')
    expect(texts('.vc-select-selection-item s')).toEqual(['a', 'b'])
    expect(texts('.vc-select-selection-item-remove i')).toEqual(['x', 'x'])
    expect(query('.vc-select-content-item-rest u').textContent).toBe('1 more')
    expect(labels()).toEqual(['0a', '1b', '2c'])
    expect(query('.vc-select-dropdown header').textContent).toBe('top')
    expect(texts('.vc-select-item-option-state')).toEqual(['on', 'on', 'on'])

    state.value = ['c']
    state.open = false
    await flush()
    expect(texts('.vc-select-selection-item s')).toEqual(['c'])
    expect(query('.vc-select-suffix').textContent).toBe('open false')
    state.tagRender = ({ label, value, index }: any) => createNode(Field, () => ({ 'data-tag': `${value}${index}${typeof label}` }))
    await flush()
    expect(query('.vc-select-content-item .field input').dataset.tag).toMatch(/^c0/)
  })

  it('shows a label of the options in the list and in the selector', async () => {
    mountSelect({ open: true, value: 'a', options: [{ value: 'a', label: () => element('b', 'A') }, { label: () => 'Group', options: [{ value: 'b', label: 'B' }] }] })
    await flush()
    expect(query('.vc-select-content b').textContent).toBe('A')
    expect(labels()).toEqual(['A', 'B'])
    expect(query('.vc-select-item-group').textContent).toBe('Group')
  })

  it('warns about child elements, which it does not read', async () => {
    const warn = vi.spyOn(console, 'error').mockImplementation(() => {})
    mountSelect({ options: undefined, open: true }, { default: () => createNode(Option as any, () => ({ value: 'a' })) })
    await flush()
    expect(warn.mock.calls.join()).toContain('options')
    expect(labels()).toEqual([])
    expect(query('.vc-select-item-empty').textContent).toBe('Not Found')
  })

  it('has an own component or element for the input and the root', async () => {
    const onSearch = vi.fn()
    const { state, instance } = mountSelect({ mode: 'combobox', onSearch, getInputElement: () => Field })
    expect(query('.vc-select').className).toContain('vc-select-customize-input')
    expect(query('.field input').className).toBe('vc-select-input')
    await type('q')
    expect(onSearch).toHaveBeenLastCalledWith('q')
    expect(query<HTMLInputElement>('input').value).toBe('q')
    instance.focus()
    expect(document.activeElement).toBe(query('input'))

    const area = document.createElement('textarea')
    state.getInputElement = () => area
    await flush()
    expect(query('textarea')).toBe(area)
    expect(area.value).toBe('q')
    expect(area.getAttribute('role')).toBe('combobox')

    state.getInputElement = undefined
    state.components = { root: 'section' }
    await flush()
    expect(query('.vc-select')).toBe(null)
    fire(query('section'), 'click')
    await flush()
    expect(query('.vc-select-dropdown')).not.toBe(null)
  })
})

describe('base select in a plain Vapor app', () => {
  it.each([
    ['as it is', {}],
    ['inside of popupRender', { popupRender: (list: any) => [element('p', 'above'), list] }],
  ])('drives a list from an SFC %s', async (_, props) => {
    const { state, instance } = mountVapor(BaseHost, { show: true, options: { mode: 'multiple', ...props } })
    expect(texts('.x-selection-item-content')).toEqual(['X', 'Y'])
    await press('Enter', 13)
    expect(query('ul').dataset).toMatchObject({ open: 'true', multiple: 'true' })
    const active = () => texts('.active').map(text => text?.trim())
    expect(active()).toEqual(['x'])
    await press('ArrowDown', 40)
    expect(active()).toEqual(['y'])
    instance.select.scrollTo(2)
    await flush()
    expect(active()).toEqual(['z'])

    instance.select.scrollTo(0)
    await type('z')
    expect(instance.searchValue).toBe('z')
    expect(texts('li').map(text => text?.trim())).toEqual(['z'])

    await press('Enter', 13)
    expect(query('.x').className).not.toContain('x-open')
    expect(instance.select.nativeElement).toBe(query('.x'))
    expect(query('.x').className).toContain('outer')

    query('.x-selection-item-remove').click()
    await flush()
    expect(instance.displayValues.map(({ value }: any) => value)).toEqual(['y'])
    state.show = false
    await flush()
    expect(queryAll('.x, .x-dropdown')).toEqual([])
  })

  it('takes a component for the selector', async () => {
    const { instance } = mountVapor(BaseHost, { show: true, options: { 'getRawInputElement': () => Field, 'data-raw': '1' } })
    expect(query('.x')).toBe(null)
    const input = query('.field input')
    expect(input.dataset.raw).toBe('1')
    expect(input.className).toContain('outer')
    fire(input, 'click')
    await flush()
    expect(query('ul')).not.toBe(null)
    instance.select.focus()
    expect(document.activeElement).toBe(input)
  })
})
