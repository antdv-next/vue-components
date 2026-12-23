import { config, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive, shallowRef } from 'vue'
import Mentions from '../src'
import { fireKey, flush, getActive, getField, getItems, getList, getMark, getMeasure, getTexts, press, settle, type } from './utils'

const options = [
  { value: 'light', label: 'Light' },
  { value: 'bamboo', label: 'Bamboo' },
  { value: 'cat', label: 'Cat' },
]

let wrapper: any

function render(props: Record<string, any> = {}) {
  const state = reactive<Record<string, any>>({ options, ...props })
  const mentions = shallowRef()
  wrapper = mount(() => <Mentions ref={mentions} {...state} />, { attachTo: document.body })
  return { state, mentions }
}

// Vue ignores an event of the same millisecond as its listener
beforeEach(() => new Promise(resolve => setTimeout(resolve, 2)))

afterEach(async () => {
  wrapper?.unmount()
  wrapper = undefined
  await settle(0)
  document.body.innerHTML = ''
})

describe('mentions measure', () => {
  it('opens on the prefix and closes on the split', async () => {
    render()
    expect(getMeasure()).toBeNull()
    await type('hi @')
    expect(getTexts()).toEqual(['Light', 'Bamboo', 'Cat'])
    expect(getActive()).toEqual(['Light'])
    await type('hi @b')
    expect(getTexts()).toEqual(['Bamboo'])
    expect(getActive()).toEqual(['Bamboo'])
    await type('hi @b ')
    expect(getMeasure()).toBeNull()
  })

  it('has the same text behind the textarea, with an element where the prefix is', async () => {
    render()
    await type('hi @b| all')
    expect(getMeasure()!.textContent).toBe('hi @b all')
    expect(getMeasure()!.previousElementSibling).toBe(getField())
    expect(getMark()).toEqual(['hi ', '@'])
  })

  it('only looks at the text before the caret', async () => {
    render()
    await type('hi| @')
    expect(getMeasure()).toBeNull()
    await type('@b @c| @l')
    expect(getTexts()).toEqual(['Cat'])
    expect(getMark()).toEqual(['@b ', '@'])
    await type('|@b @c @l', 'Home')
    expect(getMeasure()).toBeNull()
  })

  it('takes several prefixes, also longer ones', async () => {
    const onSearch = vi.fn()
    const { state } = render({ prefix: ['@', '#', '::'], onSearch })
    await type('@')
    expect(getMark()).toEqual(['', '@'])
    await type('@ #b')
    expect(getMark()).toEqual(['@ ', '#'])
    expect(getTexts()).toEqual(['Bamboo'])
    await type('::c')
    expect(getMark()).toEqual(['', '::'])
    expect(getTexts()).toEqual(['Cat'])
    expect(onSearch.mock.calls).toEqual([['', '@'], ['b', '#'], ['c', '::']])
    await press('Enter')
    expect(getField().value).toBe('::cat ')

    state.prefix = '$'
    await flush()
    await type('@')
    expect(getMeasure()).toBeNull()
    await type('$')
    expect(getMeasure()).toBeTruthy()
  })

  it('opens with a key that is part of typing the prefix', async () => {
    render()
    await type('@z', 'a')
    expect(getMeasure()).toBeNull()
    await type('@z', 'Shift')
    expect(getTexts()).toEqual(['Not Found'])
    await type('', 'a')
    expect(getMeasure()).toBeNull()
    await type('@z', 'AltGraph')
    expect(getMeasure()).toBeTruthy()
    await type('')
    // The first letter that matches something
    await type('@l')
    expect(getTexts()).toEqual(['Light'])
  })

  it('closes with Escape, and opens again for the next letter', async () => {
    render()
    await type('@')
    await press('Escape')
    expect(getMeasure()).toBeNull()
    await type('@b')
    expect(getTexts()).toEqual(['Bamboo'])
  })

  it('splits with something else', async () => {
    const { state } = render({ split: '|' })
    await type('@')
    const field = getField()
    field.value = '@light rain'
    field.setSelectionRange(11, 11)
    fireKey('keyup', 'n')
    await flush()
    expect(getMeasure()).toBeTruthy()
    field.value = '@light|'
    field.setSelectionRange(7, 7)
    fireKey('keyup', '|')
    await flush()
    expect(getMeasure()).toBeNull()

    state.split = ''
    await flush()
    await type('x@')
    await press('Enter')
    expect(field.value).toBe('x@light')
  })

  it('asks validateSearch', async () => {
    const validateSearch = vi.fn((text: string) => text.length <= 3)
    const onSearch = vi.fn()
    render({ validateSearch, onSearch, filterOption: false, split: '-' })
    await type('@')
    await type('@a b')
    expect(getMeasure()).toBeTruthy()
    expect(validateSearch).toHaveBeenLastCalledWith('a b', '-')
    await type('@a bc')
    expect(getMeasure()).toBeNull()
    expect(onSearch.mock.calls).toEqual([['', '@'], ['a b', '@']])
  })

  it('tells what is searched for, whether anything is found or not', async () => {
    const onSearch = vi.fn()
    render({ onSearch, options: undefined })
    await type('a')
    expect(onSearch).not.toHaveBeenCalled()
    await type('a @')
    await type('a @x')
    await type('a @x ')
    expect(onSearch.mock.calls).toEqual([['', '@'], ['x', '@']])
  })
})

describe('mentions selection', () => {
  it('moves with the arrows, around the ends and past what is disabled', async () => {
    render({ options: [{ value: 'a', disabled: true }, { value: 'b' }, { value: 'c', disabled: true }, { value: 'd' }].map(item => ({ ...item, label: item.value })) })
    await type('@')
    expect(getActive()).toEqual(['b'])
    const event = await press('ArrowDown')
    expect(event.defaultPrevented).toBe(true)
    expect(getActive()).toEqual(['d'])
    await press('ArrowDown')
    expect(getActive()).toEqual(['b'])
    await press('ArrowUp')
    expect(getActive()).toEqual(['d'])
  })

  it('does not take the arrows without a popup or an option', async () => {
    const { state } = render()
    await type('a')
    expect((await press('ArrowDown')).defaultPrevented).toBe(false)
    state.options = [{ value: 'a', label: 'a', disabled: true }]
    await type('a @')
    expect(getActive()).toEqual([])
    expect((await press('ArrowDown')).defaultPrevented).toBe(true)
    expect(getActive()).toEqual([])
    await press('Enter')
    expect(getMeasure()).toBeNull()
    expect(getField().value).toBe('a @')
  })

  it('selects with Enter and puts the caret behind it', async () => {
    const onSelect = vi.fn()
    const onChange = vi.fn()
    render({ onSelect, onChange, id: 'my' })
    getField().focus()
    await type('hi @b')
    onChange.mockClear()
    const event = await press('Enter')
    expect(event.defaultPrevented).toBe(true)
    expect(getField().value).toBe('hi @bamboo ')
    expect(getField().selectionStart).toBe('hi @bamboo '.length)
    expect(document.activeElement).toBe(getField())
    expect(getMeasure()).toBeNull()
    expect(onChange.mock.calls).toEqual([['hi @bamboo ']])
    expect(onSelect.mock.calls).toEqual([[{ value: 'bamboo', label: 'Bamboo', key: 'bamboo-my' }, '@']])
  })

  it('keeps the text behind the caret, without what is in the option already', async () => {
    render()
    await type('hi @b| all')
    await press('Enter')
    expect(getField().value).toBe('hi @bamboo all')
    await type('@li|ght')
    await press('Enter')
    expect(getField().value).toBe('@light ')
  })

  it('selects with the mouse', async () => {
    const onSelect = vi.fn()
    render({ onSelect, options: [...options, { value: 'dog', label: 'Dog', disabled: true }] })
    await type('@')
    getItems()[2]!.dispatchEvent(new MouseEvent('mouseenter'))
    await flush()
    expect(getActive()).toEqual(['Cat'])
    getItems()[3]!.dispatchEvent(new MouseEvent('mouseenter'))
    getItems()[3]!.click()
    await flush()
    expect(getActive()).toEqual(['Cat'])
    expect(getMeasure()).toBeTruthy()
    getItems()[2]!.click()
    await flush()
    expect(getField().value).toBe('@cat ')
    expect(getMeasure()).toBeNull()
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('closes with Enter when nothing is found', async () => {
    render()
    await type('@')
    await type('@zz')
    expect(getTexts()).toEqual(['Not Found'])
    expect((await press('ArrowDown')).defaultPrevented).toBe(true)
    await press('Enter')
    expect(getMeasure()).toBeNull()
    expect(getField().value).toBe('@zz')
  })

  it('does not select while silent', async () => {
    const { state } = render({ silent: true })
    await type('@')
    expect((await press('Enter')).defaultPrevented).toBe(true)
    expect(getMeasure()).toBeTruthy()
    expect(getField().value).toBe('@')
    state.silent = false
    await flush()
    await press('Enter')
    expect(getField().value).toBe('@light ')
  })

  it('keeps an enabled option active when the options change', async () => {
    const { state } = render()
    await type('@')
    await press('ArrowDown')
    await press('ArrowDown')
    expect(getActive()).toEqual(['Cat'])
    state.options = [{ value: 'x', label: 'X', disabled: true }, { value: 'y', label: 'Y' }]
    await flush()
    expect(getActive()).toEqual(['Y'])
    await press('Enter')
    expect(getField().value).toBe('@y ')
  })

  it('scrolls the active option into view once it is open', async () => {
    const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView')
    // The stub never tells that it is open
    config.global.stubs = { transition: false }
    render()
    await type('@')
    await vi.waitFor(() => expect(scrollIntoView.mock.contexts).toEqual([getItems()[0]]))
    scrollIntoView.mockClear()
    await press('ArrowDown')
    expect(scrollIntoView.mock.contexts).toEqual([getItems()[1]])
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' })
    config.global.stubs = { transition: true }
    scrollIntoView.mockRestore()
  })

  it('tells two options with the same value apart by their key', async () => {
    const onSelect = vi.fn()
    render({ id: 'i', onSelect, options: [{ value: 'a', key: '1', label: 'A1' }, { value: 'a', key: '2', label: 'A2' }] })
    await type('@')
    await press('ArrowDown')
    expect(getActive()).toEqual(['A2'])
    await press('Enter')
    expect(onSelect.mock.calls[0]![0]).toEqual({ value: 'a', key: '2-i', label: 'A2' })
  })
})

describe('mentions value', () => {
  it('keeps a controlled value until the parent changes it', async () => {
    const onChange = vi.fn()
    const { state } = render({ value: '@b', onChange })
    await type('@bx')
    await flush()
    expect(onChange.mock.calls).toEqual([['@bx']])
    state.value = '@c'
    await flush()
    expect(getField().value).toBe('@c')
    await type('@c', 'Shift')
    expect(getTexts()).toEqual(['Cat'])
    await press('Enter')
    expect(onChange).toHaveBeenLastCalledWith('@cat ')
  })

  it('follows the parent', async () => {
    const { state } = render({ value: 'a' })
    state.onChange = (value: string) => state.value = value.toUpperCase()
    await flush()
    await type('ab')
    expect(getField().value).toBe('AB')
    state.value = undefined
    await flush()
    expect(getField().value).toBe('')
  })

  it('takes a default value', async () => {
    const { state } = render({ defaultValue: 'one' })
    expect(getField().value).toBe('one')
    state.defaultValue = 'two'
    await flush()
    expect(getField().value).toBe('one')
    await type('three')
    expect(getField().value).toBe('three')
  })

  it.each([undefined, 'S'])('clears, suffix=%s', async (suffix) => {
    const onChange = vi.fn()
    const onClear = vi.fn()
    render({ defaultValue: 'a', allowClear: true, suffix, onChange, onClear })
    document.querySelector('button')!.click()
    await flush()
    expect(getField().value).toBe('')
    expect(onChange.mock.calls).toEqual([['']])
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(document.querySelector('button')!.className).toContain('vc-mentions-clear-icon-hidden')
  })
})

describe('mentions focus and keys', () => {
  it('closes on blur, but not when only the popup gets the focus', async () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    render({ onFocus, onBlur })
    getField().focus()
    expect(onFocus).toHaveBeenCalledTimes(1)
    await type('@')
    getList().focus()
    await settle()
    expect(document.activeElement).toBe(getList())
    expect(getMeasure()).toBeTruthy()
    expect(onBlur).not.toHaveBeenCalled()

    getField().focus()
    await settle()
    expect(getMeasure()).toBeTruthy()
    expect(onFocus).toHaveBeenCalledTimes(1)

    getField().blur()
    expect(onBlur).not.toHaveBeenCalled()
    await settle()
    expect(onBlur).toHaveBeenCalledTimes(1)
    expect(onBlur.mock.calls[0]![0].type).toBe('blur')
    expect(getMeasure()).toBeNull()

    getField().focus()
    expect(onFocus).toHaveBeenCalledTimes(2)
  })

  it('tells when the focus leaves the popup', async () => {
    const onBlur = vi.fn()
    render({ onBlur })
    getField().focus()
    await type('@')
    getList().focus()
    await settle()
    getList().blur()
    await settle()
    expect(onBlur).toHaveBeenCalledTimes(1)
    expect(getMeasure()).toBeNull()
  })

  it('tells about the keys, but about Enter only while it is closed', async () => {
    const calls: string[] = []
    render({
      onKeydown: (e: KeyboardEvent) => calls.push(`down ${e.key}`),
      onKeyup: (e: KeyboardEvent) => calls.push(`up ${e.key}`),
      onPressEnter: () => calls.push('enter'),
    })
    await press('Enter')
    expect(calls).toEqual(['enter', 'down Enter', 'up Enter'])
    await type('@')
    calls.length = 0
    await press('ArrowDown')
    await press('Enter')
    expect(calls).toEqual(['down ArrowDown', 'up ArrowDown', 'down Enter', 'up Enter'])
  })

  it('tells about scrolling the popup', async () => {
    const onPopupScroll = vi.fn()
    const { state } = render({ onPopupScroll })
    await type('@')
    await flush()
    getList().dispatchEvent(new Event('scroll'))
    expect(onPopupScroll).toHaveBeenCalledTimes(1)
    expect(onPopupScroll.mock.calls[0]![0].target).toBe(getList())
    state.onPopupScroll = undefined
    await flush()
    getList().dispatchEvent(new Event('scroll'))
    expect(onPopupScroll).toHaveBeenCalledTimes(1)
  })

  it('exposes its methods and elements', async () => {
    const { state, mentions } = render({ defaultValue: 'a' })
    expect(mentions.value.textarea).toBe(getField())
    expect(mentions.value.nativeElement).toBe(document.querySelector('.vc-mentions'))
    mentions.value.focus()
    expect(document.activeElement).toBe(getField())
    mentions.value.blur()
    expect(document.activeElement).toBe(document.body)

    state.suffix = 'S'
    await flush()
    expect(mentions.value.nativeElement).toBe(document.querySelector('.vc-mentions-affix-wrapper'))
    expect(mentions.value.textarea).toBe(getField())
    state.suffix = undefined
    await flush()
    expect(mentions.value.nativeElement).toBe(document.querySelector('div.vc-mentions'))
  })

  it('passes disabled, readOnly and autoFocus on', async () => {
    const { state } = render({ disabled: true, autoFocus: true, readOnly: true, suffix: 'S' })
    expect(getField().disabled).toBe(true)
    expect(getField().readOnly).toBe(true)
    expect(getField().autofocus).toBe(true)
    expect(document.querySelector('.vc-mentions-affix-wrapper')!.classList).toContain('vc-mentions-disabled')
    state.disabled = false
    state.readOnly = undefined
    await flush()
    expect(getField().disabled).toBe(false)
    expect(getField().readOnly).toBe(false)
    expect(document.querySelector('.vc-mentions-disabled')).toBeNull()
  })
})
