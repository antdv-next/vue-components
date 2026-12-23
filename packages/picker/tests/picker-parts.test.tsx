import { mount } from '@vue/test-utils'
import dayjs from 'dayjs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as vue from 'vue'
import { h, nextTick } from 'vue'
import { Picker, RangePicker } from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

const isVapor = !!(Picker as any).__vapor

let wrapper: any

/** What a Vapor component gives a render function is an instance there, which no vnode can hold */
function wrapNode(tag: string, node: any): any {
  if (!isVapor)
    return h(tag, null, [node])
  const element = document.createElement(tag)
  ;(vue as any).insert(node, element)
  return element
}

async function flush() {
  for (let i = 0; i < 4; i += 1)
    await nextTick()
}

async function mountPicker(Component: any, props: Record<string, any> = {}) {
  wrapper = mount(Component, {
    attachTo: document.body,
    props: { generateConfig, locale: enUS, ...props },
  })
  await flush()
  return wrapper
}

function all<T extends HTMLElement = HTMLElement>(selector: string) {
  return Array.from(document.body.querySelectorAll<T>(selector))
}
const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.body.querySelector<T>(selector)!
const texts = (selector: string) => all(selector).map(el => el.textContent)
const format = (dates: any[]) => dates.map(date => date?.format('YYYY-MM-DD'))

async function press(element: Element, key: string) {
  element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  await flush()
}

const september = [dayjs('2026-09-10'), dayjs('2026-09-12'), dayjs('2026-09-14')]

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

describe('root of the pickers', () => {
  it.each([['Picker', Picker], ['RangePicker', RangePicker]])('calls the mouse listeners of %s', async (_, Component) => {
    const props = { onClick: vi.fn(), onMousedown: vi.fn(), onMouseenter: vi.fn(), onMouseleave: vi.fn() }
    await mountPicker(Component, props)
    for (const type of ['mousedown', 'click', 'mouseenter', 'mouseleave'])
      find('.vc-picker').dispatchEvent(new MouseEvent(type, { bubbles: !['mouseenter', 'mouseleave'].includes(type) }))
    // RangePicker tells about a click later
    await flush()
    for (const [name, listener] of Object.entries(props))
      expect(listener, name).toHaveBeenCalledTimes(1)
  })

  it.each([['Picker', Picker], ['RangePicker', RangePicker]])('takes several listeners for a click on %s', async (_, Component) => {
    const listeners = [vi.fn(), vi.fn()]
    await mountPicker(Component, { onClick: listeners })
    find('.vc-picker').click()
    await flush()
    expect(listeners.map(listener => listener.mock.calls.length)).toEqual([1, 1])
    expect(find('.vc-picker-dropdown')).toBeTruthy()
  })

  it('merges class names and styles, and drops other attributes', async () => {
    await mountPicker(Picker, {
      'className': 'mine',
      'rootClassName': 'root',
      'classNames': { root: 'semantic', input: 'input', suffix: 'suffix', prefix: 'prefix' },
      'style': { color: 'red' },
      'styles': { root: { margin: '1px' }, input: { color: 'blue' } },
      'prefix': 'at',
      'suffix': 'icon',
      'data-x': '1',
    })
    const root = find('.vc-picker')
    expect(root.className).toBe('vc-picker mine root semantic')
    expect(root.style.cssText).toBe('margin: 1px; color: red;')
    expect(root.getAttributeNames().sort()).toEqual(['class', 'style'])
    expect(find('.vc-picker-prefix').className).toBe('vc-picker-prefix prefix')
    expect(find('.vc-picker-suffix').className).toBe('vc-picker-suffix suffix')
    expect(find('input').className).toBe('input')
    expect(find('input').style.color).toBe('blue')
  })

  it('gives its input the attributes it knows', async () => {
    await mountPicker(Picker, { id: 'a', name: 'n', role: 'combobox', placeholder: 'pick', autoComplete: 'on', required: true, tabindex: 3 })
    const input = find('input')
    const attrs = Object.fromEntries(input.getAttributeNames().map(name => [name, input.getAttribute(name)]))
    expect(attrs).toMatchObject({
      'id': 'a',
      'name': 'n',
      'role': 'combobox',
      'placeholder': 'pick',
      'autocomplete': 'on',
      'tabindex': '3',
      'aria-invalid': 'false',
    })
    expect(input.required).toBe(true)
  })

  it('exposes focus, blur and its element', async () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    await mountPicker(RangePicker, { onFocus, onBlur, id: { start: 'start', end: 'end' } })
    expect(wrapper.vm.nativeElement).toBe(find('.vc-picker'))
    wrapper.vm.focus()
    expect(document.activeElement!.id).toBe('start')
    wrapper.vm.focus({ index: 1 })
    expect(document.activeElement!.id).toBe('end')
    wrapper.vm.focus(0)
    expect(document.activeElement!.id).toBe('start')
    wrapper.vm.blur()
    expect(document.activeElement).toBe(document.body)
    expect(onFocus.mock.calls.map(args => args[1].range)).toEqual(['start', 'end', 'start'])
    expect(onBlur).toHaveBeenCalledTimes(3)
  })
})

describe('focus and the open state', () => {
  it('keeps the focus in the field that is not confirmed yet', async () => {
    await mountPicker(RangePicker, { needConfirm: true })
    const [start, end] = all<HTMLInputElement>('input')
    start!.focus()
    find('.vc-picker').click()
    await flush()
    find('.vc-picker-cell-in-view').click()
    await flush()
    end!.focus()
    await flush()
    expect(document.activeElement).toBe(start)
    find('.vc-picker-ok').click()
    await flush()
    expect(document.activeElement).toBe(end)
  })

  it('asks to open and to close when `open` is controlled', async () => {
    const onOpenChange = vi.fn()
    const onChange = vi.fn()
    await mountPicker(Picker, { open: false, onOpenChange, onChange })
    find('.vc-picker').click()
    await flush()
    expect(onOpenChange.mock.calls).toEqual([[true]])
    expect(find('.vc-picker-dropdown')).toBeNull()

    await wrapper.setProps({ open: true })
    await flush()
    const input = find<HTMLInputElement>('input')
    input.value = '2026-09-10'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    await press(input, 'Enter')
    expect(onChange.mock.calls.map(args => args[1])).toEqual(['2026-09-10'])
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(find('.vc-picker-dropdown').style.display).toBe('')
    await wrapper.setProps({ open: false })
    await vi.waitFor(() => expect(find('.vc-picker-dropdown').style.display).toBe('none'))
  })
})

describe('invalid text', () => {
  it.each([[undefined, '2026-09-10'], [true, 'abc']])('with preserveInvalidOnBlur %s leaves %s', async (preserveInvalidOnBlur, expected) => {
    await mountPicker(Picker, { preserveInvalidOnBlur, defaultValue: september[0] })
    const input = find<HTMLInputElement>('input')
    input.focus()
    input.value = 'abc'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(find('.vc-picker').className).toContain('vc-picker-invalid')
    input.blur()
    // The text goes back two frames later
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(input.value).toBe(expected)
  })
})

describe('custom content of the pickers', () => {
  it('shows nodes, and hides the wrapper of what is empty', async () => {
    await mountPicker(RangePicker, {
      prefix: <i class="prefix" />,
      suffix: <i class="suffix" />,
      separator: <i class="separator" />,
      defaultValue: september.slice(0, 2),
      allowClear: { clearIcon: <i class="clear" /> },
    })
    for (const name of ['prefix', 'suffix', 'clear'])
      expect(find(`.vc-picker-${name} > .${name}`), name).toBeTruthy()
    expect(find('.vc-picker-range-separator > .separator')).toBeTruthy()

    await wrapper.setProps({ prefix: null, suffix: null, allowClear: false })
    expect(all('.vc-picker-prefix, .vc-picker-suffix, .vc-picker-clear')).toHaveLength(0)
  })

  it('renders functions as well', async () => {
    await mountPicker(Picker, {
      prefix: () => 'P',
      suffix: () => <i>S</i>,
      allowClear: { clearIcon: () => 'C' },
      defaultValue: september[0],
    })
    expect(texts('.vc-picker-prefix')).toEqual(['P'])
    expect(texts('.vc-picker-suffix > i')).toEqual(['S'])
    expect(texts('.vc-picker-clear')).toEqual(['C'])
  })

  it('renders its input with components.input', async () => {
    const seen: any = {}
    const CustomInput = (props: any) => {
      Object.assign(seen, props)
      return h('input', { ...props, class: ['custom', props.class] })
    }
    const onChange = vi.fn()
    await mountPicker(Picker, { 'components': { input: CustomInput }, onChange, 'inputReadOnly': true, 'aria-label': 'x' })
    const input = find<HTMLInputElement>('input.custom')
    expect(seen).toMatchObject({ autoComplete: 'off', readOnly: true, value: '' })
    wrapper.vm.focus()
    expect(document.activeElement).toBe(input)

    input.value = '2026-09-10'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    await press(input, 'Enter')
    expect(onChange.mock.calls.map(args => args[1])).toEqual(['2026-09-10'])
    expect(find('input')).toBe(input)
    expect(input.value).toBe('2026-09-10')
  })

  it('renders the panel and a footer through functions', async () => {
    const panelRender = vi.fn((origin: any) => wrapNode('section', origin))
    const renderExtraFooter = vi.fn((mode: string) => <em>{mode}</em>)
    await mountPicker(Picker, { open: true, panelRender, renderExtraFooter, showNow: false })
    expect(find('.vc-picker-panel-container > section > .vc-picker-panel-layout')).toBeTruthy()
    expect(texts('.vc-picker-footer-extra > em')).toEqual(['date'])

    await wrapper.setProps({ renderExtraFooter: () => null, showNow: true })
    expect(find('.vc-picker-footer .vc-picker-now')).toBeTruthy()
    expect(texts('.vc-picker-footer-extra')).toEqual([])
    await wrapper.setProps({ renderExtraFooter, showNow: false })

    find('.vc-picker-month-btn').click()
    await flush()
    expect(texts('.vc-picker-footer-extra > em')).toEqual(['month'])

    await wrapper.setProps({ panelRender: () => 'nothing' })
    expect(texts('.vc-picker-panel-container')).toEqual(['nothing'])
    await wrapper.setProps({ panelRender: undefined })
    expect(find('.vc-picker-panel-container > .vc-picker-panel-layout')).toBeTruthy()
  })
})

describe('multiple dates', () => {
  it('removes a date, right away while it is closed', async () => {
    const onChange = vi.fn()
    await mountPicker(Picker, { multiple: true, defaultValue: september, onChange, removeIcon: 'x' })
    const items = texts('.vc-picker-selection-item-content')
    expect(items).toEqual(['2026-09-10', '2026-09-12', '2026-09-14'])
    expect(texts('.vc-picker-selection-item-remove-icon, .vc-picker-selection-item-remove')).toContain('x')
    expect(find<HTMLInputElement>('.vc-picker-multiple-input').value).toBe(items.join(','))

    all('.vc-picker-selection-item-remove')[1]!.click()
    await flush()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(format(onChange.mock.calls[0]![0])).toEqual(['2026-09-10', '2026-09-14'])
    expect(texts('.vc-picker-selection-item-content')).toEqual(['2026-09-10', '2026-09-14'])
    // Removing opens nothing
    expect(find('.vc-picker-dropdown')).toBeNull()
  })

  it('waits for a confirmation while it is open', async () => {
    const onChange = vi.fn()
    await mountPicker(Picker, { multiple: true, defaultValue: september, onChange, defaultOpen: true, needConfirm: true })
    all('.vc-picker-selection-item-remove')[0]!.click()
    await flush()
    expect(texts('.vc-picker-selection-item-content')).toHaveLength(2)
    expect(onChange).not.toHaveBeenCalled()
    find('.vc-picker-ok button, button.vc-picker-ok').click()
    await flush()
    expect(format(onChange.mock.calls[0]![0])).toEqual(['2026-09-12', '2026-09-14'])
  })

  it('renders tags, a limit of them and a placeholder', async () => {
    const tagRender = vi.fn(({ label, closable, onClose }: any) => <b data-closable={closable} onClick={onClose}>{label}</b>)
    await mountPicker(Picker, { multiple: true, defaultValue: september, tagRender, maxTagCount: 2, placeholder: 'none' })
    expect(texts('.vc-picker-selector b')).toEqual(['2026-09-10', '2026-09-12'])
    expect(find('.vc-picker-selector b').dataset.closable).toBe('true')
    expect(texts('.vc-picker-selection-overflow-item-rest')).toEqual(['+ 1 ...'])
    find('.vc-picker-selector b').click()
    await flush()
    expect(texts('.vc-picker-selector b')).toEqual(['2026-09-12', '2026-09-14'])

    find('.vc-picker-selector b').click()
    await flush()
    find('.vc-picker-selector b').click()
    await flush()
    expect(texts('.vc-picker-selection-placeholder')).toEqual(['none'])
  })
})

describe('presets', () => {
  it('previews one on hover and selects it on click', async () => {
    const onChange = vi.fn()
    const lazy = vi.fn(() => [september[1], september[2]])
    await mountPicker(RangePicker, {
      open: true,
      onChange,
      presets: [{ label: <u>first</u>, value: september.slice(0, 2) }, { label: 'lazy', value: lazy }],
    })
    expect(texts('.vc-picker-presets li')).toEqual(['first', 'lazy'])
    const [first, second] = all('.vc-picker-presets li')
    const values = () => all<HTMLInputElement>('.vc-picker-input input').map(input => input.value)

    first!.dispatchEvent(new MouseEvent('mouseenter'))
    await flush()
    expect(values()).toEqual(['2026-09-10', '2026-09-12'])
    first!.dispatchEvent(new MouseEvent('mouseleave'))
    await flush()
    expect(values()).toEqual(['', ''])
    expect(lazy).not.toHaveBeenCalled()

    second!.click()
    await flush()
    expect(format(onChange.mock.calls[0]![0])).toEqual(['2026-09-12', '2026-09-14'])
    expect(values()).toEqual(['2026-09-12', '2026-09-14'])
  })
})

describe('mask input', () => {
  it('takes back the character that the browser inserts after a key', async () => {
    await mountPicker(Picker, { format: { format: 'YYYY-MM-DD', type: 'mask' }, defaultValue: september[0] })
    const input = find<HTMLInputElement>('input')
    input.focus()
    await flush()
    await press(input, 'ArrowRight')
    await press(input, '2')
    input.setRangeText('2')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await flush()
    expect(input.value).toBe('2026-02-10')
    expect([input.selectionStart, input.selectionEnd]).toEqual([5, 7])
  })

  it('replaces the cell under the caret with every key', async () => {
    const onChange = vi.fn()
    await mountPicker(Picker, { format: { format: 'YYYY-MM-DD', type: 'mask' }, defaultValue: september[0], onChange })
    const input = find<HTMLInputElement>('input')
    input.focus()
    input.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    await flush()
    const keys = async (list: string) => {
      for (const key of list)
        await press(input, key)
    }
    await press(input, 'ArrowRight')
    await press(input, 'ArrowRight')
    const [start, end] = [input.selectionStart!, input.selectionEnd!]
    expect(input.value.slice(start, end)).toMatch(/^\d+$/)
    await press(input, 'ArrowUp')
    expect(input.value).not.toBe('2026-09-10')
    await press(input, 'ArrowDown')
    expect(input.value).toBe('2026-09-10')
    await keys('21')
    expect(input.value).toHaveLength(10)
    expect(input.value).not.toBe('2026-09-10')
    const typed = input.value
    await press(input, 'Enter')
    expect(onChange.mock.calls.map(args => args[1])).toEqual([typed])
  })
})
