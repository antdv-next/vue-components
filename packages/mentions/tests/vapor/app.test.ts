import createNode from '@v-c/util/dist/createNode'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { template } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Mentions from '../../src'
import { flush, getActive, getField, getItems, getList, getMark, getMeasure, getPopup, getTexts, press, settle, type } from '../utils'
import Host from './Host.vue'
import Label from './Label.vue'

const options = ['light', 'bamboo', 'cat'].map(value => ({ value, label: value.toUpperCase() }))

const element = (html: string) => template(html)() as HTMLElement

async function mountMentions(props: Record<string, any> = {}, slots?: any) {
  const result = mountVapor(Mentions, { options, ...props }, slots)
  await settle(2)
  return { ...result, getRoot: () => result.host.firstElementChild as HTMLElement }
}

afterEach(async () => {
  vi.restoreAllMocks()
})

describe('mentions in a plain Vapor app', () => {
  it('opens, moves, searches and selects', async () => {
    const onSelect = vi.fn()
    const onSearch = vi.fn()
    const onChange = vi.fn()
    await mountMentions({ onSelect, onSearch, onChange, id: 'i' })
    getField().focus()
    await type('hi @')
    expect(getMark()).toEqual(['hi ', '@'])
    expect(getTexts()).toEqual(['LIGHT', 'BAMBOO', 'CAT'])
    await press('ArrowDown')
    expect(getActive()).toEqual(['BAMBOO'])
    getItems()[2]!.dispatchEvent(new MouseEvent('mouseenter'))
    await flush()
    expect(getActive()).toEqual(['CAT'])
    await type('hi @b')
    expect(getTexts()).toEqual(['BAMBOO'])
    expect(onSearch.mock.calls).toEqual([['', '@'], ['b', '@']])
    await press('Enter')
    expect(getField().value).toBe('hi @bamboo ')
    expect(getField().selectionStart).toBe(11)
    expect(onChange).toHaveBeenLastCalledWith('hi @bamboo ')
    expect(onSelect.mock.calls).toEqual([[{ value: 'bamboo', label: 'BAMBOO', key: 'bamboo-i' }, '@']])
    expect(getMeasure()).toBeNull()
    expect(getPopup()).toBeNull()
  })

  it('closes on blur, but not when only the popup gets the focus', async () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()
    const onPopupScroll = vi.fn()
    await mountMentions({ onFocus, onBlur, onPopupScroll })
    getField().focus()
    await type('@')
    await settle()
    getList().dispatchEvent(new Event('scroll'))
    expect(onPopupScroll).toHaveBeenCalledTimes(1)
    getList().focus()
    await settle()
    expect(getMeasure()).toBeTruthy()
    getItems()[0]!.click()
    await settle()
    expect(document.activeElement).toBe(getField())
    expect(getField().value).toBe('@light ')
    getField().blur()
    await settle()
    expect([onFocus, onBlur].map(fn => fn.mock.calls.length)).toEqual([1, 1])
  })

  it('updates in place', async () => {
    const { state, getRoot } = await mountMentions()
    const field = getField()
    expect(getRoot().className).toBe('vc-mentions vc-mentions')
    Object.assign(state, { 'class': 'c', 'className': 'n', 'style': { color: 'red', resize: 'none' }, 'data-x': '1', 'disabled': true, 'placeholder': 'p', 'rows': 3, 'classNames': { mentions: 'm', textarea: 't' } })
    await flush()
    expect(getField()).toBe(field)
    expect(getRoot().className).toBe('vc-mentions m n c vc-mentions n c')
    expect(getRoot().style.color).toBe('red')
    expect(field.className).toBe('vc-textarea t vc-textarea-disabled')
    expect([field.dataset.x, field.disabled, field.placeholder, field.rows, field.style.resize]).toEqual(['1', true, 'p', 3, 'none'])
    delete state.placeholder
    delete state['data-x']
    delete state.class
    delete state.disabled
    await flush()
    expect([field.dataset.x, field.disabled, field.placeholder]).toEqual([undefined, false, ''])
    expect(getRoot().className).toBe('vc-mentions m n vc-mentions n')

    // The items as well
    await type('@')
    const [item] = getItems()
    state.options = [{ value: 'light', label: 'other', class: 'c', style: { color: 'red' } }, { value: 'x', label: 'x', disabled: true }]
    await flush()
    expect(getItems()[0]).toBe(item)
    expect(getTexts()).toEqual(['other', 'x'])
    expect(item!.classList).toContain('c')
    expect(getItems()[1]!.getAttribute('aria-disabled')).toBe('true')
    const popup = getPopup()!
    state.popupClassName = 'p'
    state.styles = { popup: { zIndex: 7 } }
    await flush()
    expect(getPopup()).toBe(popup)
    expect(popup.className).toMatch(/^vc-mentions-dropdown p/)
    expect(popup.style.zIndex).toBe('7')
  })

  it('renders components, elements and text as content', async () => {
    const { state } = await mountMentions({
      options: [
        { value: 'a', label: () => createNode(Label) },
        { value: 'b', label: () => element('<i>dom</i>') },
        { value: 'c', label: 'text' },
      ],
      filterOption: false,
      notFoundContent: () => element('<u>none</u>'),
    })
    await type('@')
    expect(getTexts()).toEqual(['0', 'dom', 'text'])
    getItems()[0]!.querySelector('b')!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    await press('ArrowDown')
    // What is in the items stays
    expect(getTexts()).toEqual(['1', 'dom', 'text'])
    state.options = []
    await flush()
    expect(getItems()[0]!.querySelector('u')!.textContent).toBe('none')
  })

  it('keeps the labels of the options that are still found', async () => {
    const label = vi.fn(() => createNode(Label))
    const list = [{ value: 'ba', label }, { value: 'bb', label }, { value: 'c' }]
    const { state } = await mountMentions({ options: list })
    await type('@')
    const item = getItems()[1]!
    const content = item.querySelector('b')!
    content.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    await type('@b')
    state.options = list.map(option => ({ ...option }))
    await type('@bb')
    expect(getItems()).toEqual([item])
    expect(item.querySelector('b')).toBe(content)
    expect(content.textContent).toBe('1')
    expect(label).toHaveBeenCalledTimes(2)

    state.options = [{ value: 'bb', label: 'other' }]
    await flush()
    expect(getTexts()).toEqual(['other'])
  })

  it('renders popupRender around the menu, which stays while it is used', async () => {
    const popupRender = vi.fn((menu: any) => [element('<header>head</header>'), menu])
    const { state } = await mountMentions({ popupRender })
    await type('@')
    const list = getList()
    expect(getPopup()!.querySelector('header')).toBeTruthy()
    await press('ArrowDown')
    state.options = options.slice(1)
    await flush()
    expect(getTexts()).toEqual(['BAMBOO', 'CAT'])
    expect(getList()).toBe(list)
    expect(popupRender).toHaveBeenCalledTimes(1)
    getItems()[1]!.click()
    await flush()
    expect(getField().value).toBe('@cat ')
  })

  it('exposes the same as in the Virtual DOM, with and without a wrapper', async () => {
    const { state, instance, getRoot } = await mountMentions({ defaultValue: 'a', allowClear: false })
    expect(instance.nativeElement).toBe(getRoot())
    expect(instance.textarea).toBe(getField())
    instance.focus()
    expect(document.activeElement).toBe(getField())
    instance.blur()
    expect(document.activeElement).toBe(document.body)
    state.allowClear = true
    await flush()
    expect(getRoot().className).toBe('vc-mentions-affix-wrapper vc-mentions vc-mentions-has-suffix')
    expect(instance.nativeElement).toBe(getRoot())
    expect(instance.textarea).toBe(getField())
    await settle(2)
    await type('ab')
    getRoot().querySelector('button')!.click()
    await flush()
    expect(getField().value).toBe('')
    state.allowClear = undefined
    await flush()
    expect(instance.nativeElement).toBe(getRoot())
    expect(getRoot().tagName).toBe('DIV')
  })

  it('works in a template, with v-show on its root', async () => {
    const { state, instance, host } = mountVapor(Host, { show: true, visible: false, names: ['a', 'b'] })
    const root = () => host.firstElementChild as HTMLElement
    await settle(2)
    expect(root().style.display).toBe('none')
    state.visible = true
    await flush()
    expect(root().style.display).toBe('')
    await type('@')
    expect(getTexts()).toEqual(['0', '0'])
    await press('ArrowDown')
    await press('Enter')
    expect(instance.value).toBe('@b ')
    expect(instance.selected).toBe('b')
    instance.value = 'set'
    await flush()
    expect(getField().value).toBe('set')

    state.suffix = 'S'
    state.visible = false
    await flush()
    expect(root().className).toContain('vc-mentions-affix-wrapper')
    expect(root().style.display).toBe('none')
    expect(getField().value).toBe('set')

    state.visible = true
    await settle(2)
    await type('@')
    expect(getPopup()).toBeTruthy()
    state.show = false
    await settle()
    expect(getPopup()).toBeNull()
    expect(host.children).toHaveLength(0)
    expect(instance.mentions).toBeFalsy()
  })
})

it('leaves nothing behind', async () => {
  await settle()
  expect(document.body.innerHTML).toBe('')
})
