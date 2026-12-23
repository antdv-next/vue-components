import type { InputRef } from '../src'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref, shallowRef } from 'vue'
import Input, { BaseInput } from '../src'

/** Vapor also writes the `value` attribute, and Vue leaves comments for what is not rendered. */
function getHTML(el: Element) {
  return el.outerHTML.replace(/ value="[^"]*"/g, '').replace(/<!--.*?-->/g, '')
}

function mountInput(props: Record<string, any>, slots?: Record<string, any>) {
  const host = document.body.appendChild(document.createElement('div'))
  const inputRef = shallowRef<InputRef>()
  const state = shallowRef(props)
  const wrapper = mount(() => <Input ref={inputRef as any} {...state.value} v-slots={slots} />, { attachTo: host })
  return {
    wrapper,
    getInput: () => wrapper.element.parentElement!.querySelector('input')!,
    getRoot: () => wrapper.element as HTMLElement,
    api: () => inputRef.value!,
    update: async (next: Record<string, any>) => {
      state.value = { ...state.value, ...next }
      await nextTick()
    },
  }
}

async function type(input: HTMLInputElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  await nextTick()
}

afterEach(() => {
  document.body.innerHTML = ''
})

const semantic = {
  classNames: { affixWrapper: 'c-affix', prefix: 'c-prefix', suffix: 'c-suffix', groupWrapper: 'c-group', wrapper: 'c-wrapper', variant: 'c-variant', clear: 'c-clear', input: 'c-input', count: 'c-count' },
  styles: { affixWrapper: { top: '1px' }, prefix: { top: '2px' }, suffix: { top: '3px' }, clear: { top: '4px' }, input: { top: '5px' }, count: { top: '6px' } },
}

describe('input DOM', () => {
  it('renders nothing but the input without any wrapper', () => {
    const { getRoot } = mountInput({
      ...semantic,
      'id': 'a',
      'name': 'n',
      'data-id': '1',
      'class': 'own',
      'style': { left: '1px' },
      'placeholder': 'p',
      'maxLength': 5,
      'readOnly': true,
      'disabled': true,
      'autoComplete': 'off',
      'htmlSize': 3,
      'hidden': true,
    })
    expect(getHTML(getRoot())).toBe('<input id="a" name="n" data-id="1" placeholder="p" maxlength="5" autocomplete="off" disabled="" class="vc-input vc-input-disabled c-input c-variant own" style="top: 5px; left: 1px;" size="3" type="text" readonly="" hidden="">')
  })

  it('wraps the input for a prefix, a suffix or the clear button', () => {
    const { getRoot } = mountInput({
      ...semantic,
      id: 'a',
      class: 'own',
      style: { left: '1px' },
      prefix: 'P',
      suffix: 'S',
      allowClear: true,
      defaultValue: 'x',
      hidden: true,
      dataAttrs: { affixWrapper: { 'data-x': '1' } },
    })
    expect(getHTML(getRoot())).toBe('<span class="vc-input-affix-wrapper vc-input-affix-wrapper-input-with-clear-btn c-affix c-variant own" style="top: 1px; left: 1px;" data-x="1" hidden="">'
      + '<span class="vc-input-prefix c-prefix" style="top: 2px;">P</span>'
      + '<input id="a" class="vc-input c-input" style="top: 5px;" type="text">'
      + '<span class="vc-input-suffix c-suffix" style="top: 3px;"><button type="button" aria-label="Clear" class="vc-input-clear-icon c-clear vc-input-clear-icon-has-suffix" style="top: 4px;">✖</button>S</span>'
      + '</span>')
  })

  it('wraps it once more for addons', () => {
    const { getRoot } = mountInput({ ...semantic, class: 'own', style: { left: '1px' }, addonBefore: 'B', addonAfter: 'A', prefix: 'P', disabled: true, readOnly: true })
    expect(getHTML(getRoot())).toBe('<span class="vc-input-group-wrapper vc-input-group-wrapper-disabled c-group own" style="left: 1px;">'
      + '<span class="vc-input-wrapper vc-input-group c-wrapper">'
      + '<span class="vc-input-group-addon">B</span>'
      + '<span class="vc-input-affix-wrapper vc-input-disabled vc-input-affix-wrapper-disabled vc-input-affix-wrapper-readonly c-affix c-variant" style="top: 1px;"><span class="vc-input-prefix c-prefix" style="top: 2px;">P</span>'
      + '<input disabled="" class="vc-input vc-input-disabled c-input" style="top: 5px;" type="text" readonly=""></span>'
      + '<span class="vc-input-group-addon">A</span>'
      + '</span></span>')
  })

  it('keeps the variant on the input in a group', () => {
    const { getRoot } = mountInput({ ...semantic, addonAfter: 'A' })
    expect(getHTML(getRoot())).toBe('<span class="vc-input-group-wrapper c-group"><span class="vc-input-wrapper vc-input-group c-wrapper">'
      + '<input class="vc-input c-input c-variant" style="top: 5px;" type="text">'
      + '<span class="vc-input-group-addon">A</span></span></span>')
  })

  it('takes other elements for the wrappers', async () => {
    const { getRoot, update } = mountInput({ prefix: 'P', addonBefore: 'B', components: { affixWrapper: 'div', groupWrapper: 'div', wrapper: 'div', groupAddon: 'div' } })
    expect(getHTML(getRoot())).toBe('<div class="vc-input-group-wrapper"><div class="vc-input-wrapper vc-input-group"><div class="vc-input-group-addon">B</div>'
      + '<div class="vc-input-affix-wrapper"><span class="vc-input-prefix">P</span><input class="vc-input" type="text"></div></div></div>')
    await update({ components: undefined })
    expect(getRoot().tagName).toBe('SPAN')
    expect(getRoot().querySelectorAll('div')).toHaveLength(0)
  })

  it.each([undefined, 'P'])('writes what is undefined only in place of something else (prefix: %s)', async (prefix) => {
    const { getInput, update } = mountInput({ prefix, 'htmlSize': 3, 'maxLength': 4, 'placeholder': 'p', 'autoComplete': 'off', 'readOnly': true, 'data-id': '1' })
    const names = ['size', 'maxlength', 'placeholder', 'autocomplete', 'readonly']
    const read = () => names.map(name => getInput().getAttribute(name))
    expect(read()).toEqual(['3', '4', 'p', 'off', ''])
    await update({ htmlSize: undefined, maxLength: undefined, placeholder: undefined, autoComplete: undefined, readOnly: undefined })
    expect(read()).toEqual([null, null, null, null, null])
    // Attributes, and not the props of nearly the same name
    await update({ maxlength: 7, size: 8 })
    expect(read()).toEqual([null, null, null, null, null])
    await update({ htmlSize: 5, maxLength: 6 })
    expect(read()).toEqual(['5', '6', null, null, null])
  })

  it('updates attributes, classes and styles in place', async () => {
    const { getInput, update } = mountInput({ 'class': 'a', 'style': { color: 'red' }, 'data-id': '1', 'disabled': false })
    const input = getInput()
    await update({ 'class': 'b', 'style': { color: 'blue' }, 'data-id': '2', 'title': 'late', 'disabled': true, 'prefixCls': 'x', 'type': 'password' })
    expect(getInput()).toBe(input)
    expect(getHTML(input)).toContain('class="x x-disabled b"')
    expect(input.style.color).toBe('blue')
    expect(input.dataset.id).toBe('2')
    expect(input.title).toBe('late')
    expect(input.disabled).toBe(true)
    expect(input.type).toBe('password')
    await update({ 'data-id': undefined, 'disabled': undefined })
    expect(input.hasAttribute('data-id')).toBe(false)
    expect(input.disabled).toBe(false)
  })

  it('moves the root attributes along when a wrapper comes and goes', async () => {
    const { getRoot, getInput, update } = mountInput({ class: 'own', defaultValue: 'v' })
    expect(getRoot()).toBe(getInput())
    await update({ prefix: 'P' })
    expect(getRoot().className).toBe('vc-input-affix-wrapper own')
    expect(getInput().className).toBe('vc-input')
    expect(getInput().value).toBe('v')
    await update({ addonAfter: 'A' })
    expect(getRoot().className).toBe('vc-input-group-wrapper own')
    await update({ prefix: undefined, addonAfter: undefined })
    expect(getRoot().className).toBe('vc-input own')
    expect(getInput().value).toBe('v')
  })
})

describe('input content', () => {
  const names = { prefix: '.vc-input-prefix', suffix: '.vc-input-suffix', addonBefore: '.vc-input-group-addon', addonAfter: '.vc-input-group-addon' }

  it.each(Object.entries(names))('%s takes a node, a function-made node or a slot', async (name, selector) => {
    const { getRoot, update } = mountInput({ [name]: <b>node</b> })
    expect(getRoot().querySelector(`${selector} b`)!.textContent).toBe('node')
    await update({ [name]: 'text' })
    expect(getRoot().querySelector(selector)!.textContent).toBe('text')
    await update({ [name]: undefined })
    expect(getRoot().tagName).toBe('INPUT')

    const slotted = mountInput({ [name]: 'prop' }, { [name]: () => <i>slot</i> })
    expect(slotted.getRoot().querySelector(selector)!.innerHTML.replace(/<!--.*?-->/g, '')).toBe('<i>slot</i>')
  })

  it('follows a slot that is added, changed and removed', async () => {
    const text = ref<string | null>(null)
    const wrapper = mount(() => {
      const value = text.value
      return <Input v-slots={value ? { suffix: () => <i>{value}</i> } : {}} />
    })
    expect(wrapper.find('.vc-input-suffix').exists()).toBe(false)
    text.value = 'a'
    await nextTick()
    expect(wrapper.find('.vc-input-suffix i').text()).toBe('a')
    text.value = 'b'
    await nextTick()
    expect(wrapper.find('.vc-input-suffix i').text()).toBe('b')
    text.value = null
    await nextTick()
    expect(wrapper.find('.vc-input-suffix').exists()).toBe(false)
  })

  it('focuses the input on a click inside of the wrapper only', () => {
    const { getRoot, getInput } = mountInput({ prefix: 'P', addonBefore: 'B' })
    getRoot().querySelector<HTMLElement>('.vc-input-group-addon')!.click()
    expect(document.activeElement).not.toBe(getInput())
    getRoot().querySelector<HTMLElement>('.vc-input-prefix')!.click()
    expect(document.activeElement).toBe(getInput())
  })

  it('hides the clear button while there is nothing to clear', async () => {
    const { getRoot, getInput, update } = mountInput({ allowClear: true })
    const button = getRoot().querySelector('button')!
    expect(button.className).toBe('vc-input-clear-icon vc-input-clear-icon-hidden')
    await type(getInput(), 'a')
    expect(button.className).toBe('vc-input-clear-icon')
    await update({ readOnly: true })
    expect(button.className).toContain('hidden')
    await update({ readOnly: false, disabled: true })
    expect(button.className).toContain('hidden')
  })

  it('does not blur the input when the clear button is pressed', () => {
    const { getRoot } = mountInput({ allowClear: true, defaultValue: 'a' })
    const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    getRoot().querySelector('button')!.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })
})

describe('input value', () => {
  it('restores a controlled value that the parent does not change', async () => {
    const values: string[] = []
    const { getInput, update } = mountInput({ value: 'a', onChange: (e: any) => values.push(e.target.value) })
    const input = getInput()
    await type(input, 'ab')
    expect(values).toEqual(['ab'])
    expect(input.value).toBe('a')
    await type(input, 'abc')
    expect(values).toEqual(['ab', 'abc'])
    expect(input.value).toBe('a')

    await update({ value: null })
    expect(input.value).toBe('')
    await type(input, 'x')
    expect(input.value).toBe('')
    await update({ value: 0 })
    expect(input.value).toBe('0')
  })

  it('restores it after clearing too', async () => {
    const onChange = vi.fn()
    const { getInput, getRoot } = mountInput({ value: 'a', allowClear: true, onChange })
    getRoot().querySelector('button')!.click()
    await nextTick()
    expect(onChange.mock.calls[0][0].target.value).toBe('')
    expect(getInput().value).toBe('a')
  })

  it('takes over what the parent makes of the input', async () => {
    const value = ref('')
    const wrapper = mount(() => <Input value={value.value} onChange={(e: any) => value.value = e.target.value.toUpperCase()} />)
    const input = wrapper.find('input').element
    await type(input, 'a')
    expect(input.value).toBe('A')
    // The value stays the same, so that nothing but the input itself has to be put right
    await type(input, 'a')
    expect(input.value).toBe('A')
  })

  it('becomes empty once the value is released', async () => {
    const { getInput, update } = mountInput({ value: 'a' })
    await update({ value: undefined })
    expect(getInput().value).toBe('')
    await type(getInput(), 'b')
    expect(getInput().value).toBe('b')
  })

  it('sets the value after the attributes that limit it', () => {
    const { getInput } = mountInput({ type: 'range', min: 100, max: 200, step: 5, value: 150 })
    expect(getInput().value).toBe('150')
  })

  it('reports the real input, or a copy with the new value when it differs', async () => {
    const targets: HTMLInputElement[] = []
    const { getInput, getRoot } = mountInput({ allowClear: true, onChange: (e: any) => targets.push(e.target) })
    await type(getInput(), 'a')
    expect(targets[0]).toBe(getInput())
    getRoot().querySelector('button')!.click()
    expect(targets[1]).not.toBe(getInput())
    expect(targets[1].value).toBe('')
  })
})

describe('input count', () => {
  const getCount = (el: HTMLElement) => el.querySelector('.vc-input-show-count-suffix')

  it('shows the length, the limit and marks what is too long', async () => {
    const { getRoot, getInput, update } = mountInput({ showCount: true, defaultValue: 'abc' })
    expect(getHTML(getRoot())).toBe('<span class="vc-input-affix-wrapper"><input class="vc-input" type="text"><span class="vc-input-suffix"><span class="vc-input-show-count-suffix">3</span></span></span>')
    await update({ maxLength: 5 })
    expect(getCount(getRoot())!.textContent).toBe('3 / 5')
    await update({ count: { max: 2 } })
    expect(getCount(getRoot())!.textContent).toBe('3 / 2')
    expect(getRoot().className).toContain('vc-input-out-of-range')
    await type(getInput(), 'a')
    expect(getCount(getRoot())!.textContent).toBe('1 / 2')
    expect(getRoot().className).not.toContain('vc-input-out-of-range')
  })

  it('marks an input without wrapper too', () => {
    expect(mountInput({ count: { max: 1 }, defaultValue: 'ab' }).getRoot().className).toBe('vc-input vc-input-out-of-range')
  })

  it('takes a formatter that returns text or nodes, and comes before the suffix', async () => {
    const formatter = vi.fn(({ value, count, maxLength }: any) => `${value}:${count}:${maxLength}`)
    const { getRoot, update } = mountInput({ ...semantic, showCount: { formatter }, maxLength: 9, defaultValue: 'ab', suffix: 'S' })
    expect(getHTML(getRoot().querySelector('.vc-input-suffix')!)).toBe('<span class="vc-input-suffix c-suffix" style="top: 3px;">'
      + '<span class="vc-input-show-count-suffix vc-input-show-count-has-suffix c-count" style="top: 6px;">ab:2:9</span>S</span>')
    await update({ count: { show: ({ count }: any) => <b>{count}</b> } })
    expect(getCount(getRoot())!.innerHTML.replace(/<!--.*?-->/g, '')).toBe('<b>2</b>')
  })

  it('cuts the value with exceedFormatter', async () => {
    const values: string[] = []
    const { getInput } = mountInput({
      onChange: (e: any) => values.push(e.target.value),
      count: { max: 3, exceedFormatter: (value: string, { max }: any) => value.slice(0, max) },
    })
    const input = getInput()
    const setSelectionRange = vi.spyOn(input, 'setSelectionRange')
    input.value = 'abcde'
    input.setSelectionRange(2, 2)
    setSelectionRange.mockClear()
    input.dispatchEvent(new Event('input'))
    await nextTick()
    await nextTick()
    expect(values).toEqual(['abc'])
    expect(input.value).toBe('abc')
    expect(setSelectionRange).toHaveBeenCalledWith(2, 2)
  })

  it('cuts it at the limit too, where the value stays the same', async () => {
    const { getInput } = mountInput({
      defaultValue: 'abc',
      count: { max: 3, exceedFormatter: (value: string, { max }: any) => value.slice(0, max) },
    })
    await type(getInput(), 'abcd')
    expect(getInput().value).toBe('abc')
  })
})

describe('input events', () => {
  it('fires onPressEnter once per key press and not while composing', async () => {
    const onPressEnter = vi.fn()
    const onKeyDown = vi.fn()
    const onKeyUp = vi.fn()
    const { getInput } = mountInput({ onPressEnter, onKeyDown, onKeyUp })
    const press = (name: string, init = {}) => getInput().dispatchEvent(new KeyboardEvent(name, { key: 'Enter', ...init }))
    press('keydown', { isComposing: true })
    expect(onPressEnter).not.toHaveBeenCalled()
    press('keydown')
    press('keydown')
    expect(onPressEnter).toHaveBeenCalledTimes(1)
    press('keyup')
    press('keydown')
    expect(onPressEnter).toHaveBeenCalledTimes(2)
    getInput().dispatchEvent(new FocusEvent('blur'))
    press('keydown')
    expect(onPressEnter).toHaveBeenCalledTimes(3)
    expect(onKeyDown).toHaveBeenCalledTimes(5)
    expect(onKeyUp).toHaveBeenCalledTimes(1)
  })

  it('marks the wrapper as focused, until blur or disabled', async () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    const { getRoot, getInput, update } = mountInput({ prefix: 'P', onFocus, onBlur })
    getInput().dispatchEvent(new FocusEvent('focus'))
    await nextTick()
    expect(getRoot().className).toContain('vc-input-affix-wrapper-focused')
    getInput().dispatchEvent(new FocusEvent('blur'))
    await nextTick()
    expect(getRoot().className).not.toContain('focused')
    getInput().dispatchEvent(new FocusEvent('focus'))
    await update({ disabled: true })
    expect(getRoot().className).not.toContain('focused')
    expect(onFocus).toHaveBeenCalledTimes(2)
    expect(onBlur).toHaveBeenCalledTimes(1)
  })

  it('runs listeners passed as attributes next to its own', async () => {
    const onInput = vi.fn()
    const onKeydown = vi.fn()
    const onPaste = vi.fn()
    const onChange = vi.fn()
    const { getInput } = mountInput({ onInput, onKeydown, onPaste, onChange })
    await type(getInput(), 'a')
    getInput().dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }))
    getInput().dispatchEvent(new Event('paste'))
    expect([onInput, onKeydown, onPaste, onChange].map(fn => fn.mock.calls.length)).toEqual([1, 1, 1, 1])
  })
})

describe('input ref', () => {
  it.each([
    ['input', {}, 'INPUT'],
    ['affix wrapper', { prefix: 'P' }, 'SPAN'],
    ['group', { addonBefore: 'B', suffix: 'S' }, 'SPAN'],
  ])('exposes the %s as nativeElement', async (_name, props, tag) => {
    const { api, getRoot, getInput } = mountInput(props)
    await nextTick()
    expect(getRoot().tagName).toBe(tag)
    expect(api().nativeElement).toBe(getRoot())
    expect(api().input).toBe(getInput())
  })

  it('exposes the methods of the input', async () => {
    const { api, getInput } = mountInput({ defaultValue: 'abcd' })
    const input = getInput()
    api().focus({ cursor: 'start' })
    expect(document.activeElement).toBe(input)
    expect(input.selectionEnd).toBe(0)
    api().setSelectionRange(1, 2, 'backward')
    expect([input.selectionStart, input.selectionEnd]).toEqual([1, 2])
    api().select()
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 4])
    api().blur()
    expect(document.activeElement).toBe(document.body)
  })

  it('has its name', () => {
    expect([Input.name, BaseInput.name]).toEqual(['Input', 'BaseInput'])
  })
})
