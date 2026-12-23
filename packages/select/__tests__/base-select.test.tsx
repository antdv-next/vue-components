import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, markRaw, nextTick } from 'vue'
import { BaseSelect, useBaseProps } from '../src'

let wrapper: any
const keyDown = vi.fn()
const keyUp = vi.fn()
const scrollTo = vi.fn()

const OptionList = markRaw(defineComponent({
  setup(_, { expose }) {
    const baseProps = useBaseProps()
    expose({ onKeyDown: keyDown, onKeyUp: keyUp, scrollTo })
    return () => {
      const { prefixCls, open, searchValue, multiple, notFoundContent, toggleOpen } = baseProps.value!
      return (
        <ul class={`${prefixCls}-list`} onClick={() => toggleOpen(false)}>
          {[open, searchValue, multiple, notFoundContent].join()}
        </ul>
      )
    }
  },
}))

async function mountBase(props: Record<string, any> = {}) {
  wrapper = mount(BaseSelect as any, {
    attachTo: document.body,
    props: {
      id: 'base',
      prefixCls: 'x',
      displayValues: [],
      onDisplayValuesChange: () => {},
      searchValue: '',
      onSearch: () => {},
      OptionList,
      emptyOptions: false,
      ...props,
    },
  })
  await nextTick()
  return wrapper
}
const query = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
async function press(type: string, key: string, keyCode: number) {
  query('input').dispatchEvent(new KeyboardEvent(type, { key, keyCode, which: keyCode, bubbles: true, cancelable: true } as any))
  await nextTick()
}

afterEach(() => {
  wrapper.unmount()
  document.body.innerHTML = ''
  vi.clearAllMocks()
})

describe('base select', () => {
  it('takes its first attribute after it is mounted', async () => {
    const wrapper = await mountBase()
    await wrapper.setProps({ 'data-a': '1' })
    expect(query('.x').dataset.a).toBe('1')
    await wrapper.setProps({ 'data-a': undefined, 'class': 'outer' })
    expect(query('.x').dataset.a).toBe(undefined)
    expect(query('.x').className).toBe('outer x x-single')
  })

  it.each([
    ['as it is', undefined],
    ['inside of popupRender', (list: any) => [list, <p />]],
  ])('drives a list of its own %s', async (_, popupRender) => {
    const onPopupVisibleChange = vi.fn()
    await mountBase({ popupRender, onPopupVisibleChange, showSearch: true })
    await press('keydown', 'Enter', 13)
    // Opened the popup only
    expect(keyDown).toHaveBeenCalledTimes(0)
    expect(query('.x-list').textContent).toBe('true,,false,Not Found')

    await wrapper.setProps({ searchValue: 's', mode: 'multiple', notFoundContent: 'none' })
    expect(query('.x-list').textContent).toBe('true,s,true,none')

    await press('keydown', 'ArrowDown', 40)
    await press('keyup', 'ArrowDown', 40)
    expect(keyDown).toHaveBeenCalledTimes(1)
    expect(keyUp).toHaveBeenCalledTimes(1)
    wrapper.vm.scrollTo(3)
    expect(scrollTo).toHaveBeenCalledWith(3)

    query('.x-list').click()
    await vi.waitFor(() => expect(onPopupVisibleChange.mock.calls).toEqual([[true], [false]]))
  })

  it('exposes focus, blur and its element', async () => {
    await mountBase()
    wrapper.vm.focus()
    expect(document.activeElement).toBe(query('input'))
    wrapper.vm.blur()
    expect(document.activeElement).toBe(document.body)
    expect(wrapper.vm.nativeElement).toBe(query('.x'))
  })

  it('takes a raw element for the selector', async () => {
    const onPopupVisibleChange = vi.fn()
    await mountBase({ getRawInputElement: () => <button class="raw" type="button">raw</button>, onPopupVisibleChange, class: 'outer' })
    const button = query('.raw')
    expect(query('.x')).toBe(null)
    expect(button.className).toContain('outer')
    button.click()
    await nextTick()
    await nextTick()
    expect(onPopupVisibleChange).toHaveBeenLastCalledWith(true)
    expect(query('.x-list')).not.toBe(null)
    expect(wrapper.vm.nativeElement).toBe(button)
    wrapper.vm.focus()
    expect(document.activeElement).toBe(button)
  })

  it.each([
    ['an element', () => <textarea class="mine" data-id="1" />],
    ['a name', () => 'textarea'],
  ])('takes %s for the input', async (_, getInputElement) => {
    const onSearch = vi.fn()
    await mountBase({ mode: 'combobox', showSearch: true, getInputElement, onSearch, placeholder: 'type', displayValues: [{ value: 'v' }] })
    const input = query<HTMLTextAreaElement>('textarea')
    expect(input.className).toContain('x-input')
    expect(input.value).toBe('v')
    expect(query('.x').className).toContain('x-customize-input')
    input.value = 'new'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(onSearch).toHaveBeenCalledWith('new', { source: 'typing' })
    wrapper.vm.focus()
    expect(document.activeElement).toBe(input)
  })

  it('takes components of the root and the input', async () => {
    const onKeyDown = vi.fn()
    await mountBase({ components: { input: 'textarea' }, onKeyDown })
    await wrapper.find('textarea').trigger('keydown', { key: 'a' })
    expect(onKeyDown).toHaveBeenCalledTimes(1)

    await wrapper.setProps({ components: { root: 'section' } })
    expect(query('section')).not.toBe(null)
    expect(query('.x')).toBe(null)
    query('section').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }))
    expect(onKeyDown).toHaveBeenCalledTimes(2)
  })
})
