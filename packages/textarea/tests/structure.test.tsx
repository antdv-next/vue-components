import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, shallowRef } from 'vue'
import TextArea, { ResizableTextArea } from '../src'

const isVapor = !!(TextArea as any).__vapor

/** In Vapor the static attributes come first, so there the order does not count. */
function normalize(html: string) {
  // The Virtual DOM also sets `value` as an attribute, Vapor does not
  const result = html.replace(/<!--.*?-->/g, '').replace(/ value="[^"]*"/g, '')
  return isVapor
    ? result.replace(/<\w[^>]*>/g, tag => tag.split(/(?<=^<\w+|")(?= |>)/).sort().join(''))
    : result
}

function mountHTML(props: Record<string, any>, component: any = TextArea) {
  const wrapper = mount(component, { props })
  const html = normalize(wrapper.element.outerHTML)
  wrapper.unmount()
  return html
}

describe('textarea structure', () => {
  it('is only a textarea without anything around it', () => {
    expect(mountHTML({
      class: 'c',
      style: { color: 'red' },
      classNames: { textarea: 't', variant: 'v', affixWrapper: 'a' },
      styles: { textarea: { top: '1px' } },
      disabled: true,
      placeholder: 'p',
      rows: 3,
      id: 'id',
    })).toBe(normalize('<textarea rows="3" id="id" placeholder="p" style="top: 1px; color: red;" class="vc-textarea t v c vc-textarea-disabled" disabled=""></textarea>'))
  })

  it('keeps the order in which the attributes are passed', () => {
    const count = { max: 1 }
    expect(mountHTML({ placeholder: 'p', count, rows: 3 }))
      .toBe(normalize('<textarea rows="3" placeholder="p" count="[object Object]" class="vc-textarea"></textarea>'))
    expect(mountHTML({ count, rows: 3, placeholder: 'p' }))
      .toBe(normalize('<textarea rows="3" count="[object Object]" placeholder="p" class="vc-textarea"></textarea>'))
  })

  it('wraps the textarea', () => {
    expect(mountHTML({
      'class': 'c',
      'style': { color: 'red', resize: 'none' },
      'classNames': { textarea: 't', variant: 'v', affixWrapper: 'a', count: 'n', suffix: 's', clear: 'x' },
      'styles': { textarea: { top: '1px' }, count: { left: '1px' } },
      'defaultValue': 'ab',
      'maxLength': 5,
      'readOnly': true,
      'showCount': true,
      'allowClear': true,
      'suffix': 'S',
      'data-id': '1',
    })).toBe(normalize(
      '<span class="vc-textarea-affix-wrapper vc-textarea-affix-wrapper-readonly vc-textarea-affix-wrapper-input-with-clear-btn a vc-textarea-show-count vc-textarea-textarea-allow-clear v c" style="color: red; resize: none;" data-count="2 / 5">'
      + '<textarea data-id="1" readonly="" style="resize: none; top: 1px;" class="vc-textarea t">ab</textarea>'
      + '<span class="vc-textarea-suffix s">'
      + '<button type="button" aria-label="Clear" class="vc-textarea-clear-icon x vc-textarea-clear-icon-hidden vc-textarea-clear-icon-has-suffix">✖</button>'
      + 'S<span class="vc-textarea-data-count n" style="left: 1px;">2 / 5</span></span></span>',
    ))
  })

  it('renders ResizableTextArea on its own', async () => {
    const onChange = vi.fn()
    const onKeydown = vi.fn()
    const wrapper = mount(ResizableTextArea, {
      props: { 'prefixCls': 'p', 'class': 'c', 'defaultValue': 'a', 'aria-label': 'l', onChange, onKeydown } as any,
    })
    const textarea = wrapper.element as HTMLTextAreaElement
    expect(textarea.className).toBe('p c')
    expect(textarea.getAttribute('aria-label')).toBe('l')
    expect(textarea.value).toBe('a')
    await wrapper.find('textarea').setValue('b')
    await wrapper.find('textarea').trigger('keydown', { key: 'a' })
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onKeydown).toHaveBeenCalledTimes(1)
    expect(textarea.value).toBe('b')
    wrapper.unmount()
  })

  it('moves the root attributes when a wrapper shows up', async () => {
    const state = reactive<Record<string, any>>({ value: 'a' })
    const wrapper = mount(() => <TextArea class="c" style={{ color: 'red' }} data-id="1" {...state} />)
    expect(wrapper.find('textarea').classes()).toEqual(['vc-textarea', 'c'])
    state.suffix = 'S'
    await nextTick()
    const root = wrapper.find('.vc-textarea-affix-wrapper')
    expect(root.classes()).toContain('c')
    expect(root.attributes('style')).toBe('color: red;')
    expect(wrapper.find('textarea').attributes()).toMatchObject({ 'class': 'vc-textarea', 'data-id': '1' })
    state.suffix = undefined
    await nextTick()
    expect(wrapper.find('.vc-textarea-affix-wrapper').exists()).toBe(false)
    expect(wrapper.find('textarea').element.value).toBe('a')
  })

  it.each([
    [null, ''],
    [0, '0'],
    [undefined, ''],
  ])('shows %s as "%s"', (value, text) => {
    const wrapper = mount(TextArea, { props: { value } })
    expect(wrapper.find('textarea').element.value).toBe(text)
  })

  it('clears when the value becomes undefined', async () => {
    const value = shallowRef<string | undefined>('a')
    const wrapper = mount(() => <TextArea value={value.value} />)
    value.value = undefined
    await nextTick()
    expect(wrapper.find('textarea').element.value).toBe('')
  })
})

describe('textarea count', () => {
  it('counts what is typed', async () => {
    const wrapper = mount(TextArea, { props: { showCount: true, defaultValue: 'a' } })
    const count = () => [wrapper.find('.vc-textarea-data-count').text(), wrapper.element.getAttribute('data-count')]
    expect(count()).toEqual(['1', '1'])
    await wrapper.find('textarea').setValue('abc')
    expect(count()).toEqual(['3', '3'])
    await wrapper.setProps({ maxLength: 2, class: 'c' })
    expect(count()).toEqual(['3 / 2', '3 / 2'])
    expect(wrapper.classes()).toContain('vc-textarea-out-of-range')
    // Not a native limit, or nobody could be told that it is exceeded
    expect(wrapper.find('textarea').attributes('maxlength')).toBeUndefined()
  })

  it('takes a formatter, for text and for nodes', async () => {
    const formatter = vi.fn(({ value, count, maxLength }: any) => `${value}:${count}:${maxLength}`)
    const wrapper = mount(TextArea, { props: { showCount: { formatter }, value: 'ab', maxLength: 5 } })
    expect(wrapper.find('.vc-textarea-data-count').text()).toBe('ab:2:5')
    expect(wrapper.element.getAttribute('data-count')).toBe('ab:2:5')

    await wrapper.setProps({ showCount: { formatter: ({ count }: any) => <b>{count}</b> } })
    expect(wrapper.find('.vc-textarea-data-count b').text()).toBe('2')
    expect(wrapper.element.hasAttribute('data-count')).toBe(false)

    await wrapper.setProps({ value: 'abc' })
    expect(wrapper.find('.vc-textarea-data-count b').text()).toBe('3')
  })

  it('counts with count.strategy and shows with count.show', async () => {
    const wrapper = mount(TextArea, {
      props: { count: { show: true, max: 1, strategy: (text: string) => [...text].length }, defaultValue: '👨' },
    })
    expect(wrapper.find('.vc-textarea-data-count').text()).toBe('1 / 1')
    expect(wrapper.classes()).not.toContain('vc-textarea-show-count')
    expect(wrapper.classes()).not.toContain('vc-textarea-out-of-range')
    await wrapper.find('textarea').setValue('👨👨')
    expect(wrapper.classes()).toContain('vc-textarea-out-of-range')
  })

  it.each([undefined, 'abc'])('cuts with exceedFormatter, value=%s', async (value) => {
    const onChange = vi.fn()
    const wrapper = mount(TextArea, {
      props: {
        value,
        defaultValue: 'abc',
        count: { max: 3, exceedFormatter: (text: string, { max }: any) => text.slice(0, max) },
        onChange: (e: any) => onChange(e.target.value),
      },
      attachTo: document.body,
    })
    const element = wrapper.find('textarea').element
    element.value = 'abXc'
    element.setSelectionRange(3, 3)
    await wrapper.find('textarea').trigger('input')
    await nextTick()
    expect(onChange.mock.calls).toEqual([['abX']])
    expect(element.value).toBe(value ?? 'abX')

    // Not while composing
    await wrapper.find('textarea').trigger('compositionstart')
    element.value = 'abXcd'
    await wrapper.find('textarea').trigger('input')
    expect(element.value).toBe('abXcd')
    wrapper.unmount()
  })
})

describe('textarea events and methods', () => {
  it('exposes the element and its methods', async () => {
    const field = shallowRef()
    const suffix = shallowRef<string>()
    const wrapper = mount(() => <TextArea ref={field} suffix={suffix.value} />, { attachTo: document.body })
    const element = wrapper.find('textarea').element
    expect(field.value.resizableTextArea.textArea).toBe(element)
    expect(field.value.nativeElement).toBe(element)
    field.value.focus()
    expect(document.activeElement).toBe(element)
    field.value.blur()
    expect(document.activeElement).toBe(document.body)

    suffix.value = 'S'
    await nextTick()
    expect(field.value.nativeElement).toBe(wrapper.find('.vc-textarea-affix-wrapper').element)
    expect(field.value.resizableTextArea.textArea).toBe(wrapper.find('textarea').element)
    wrapper.unmount()
  })

  it('tells about focus, keys and composition', async () => {
    const calls: string[] = []
    const on = (name: string) => () => calls.push(name)
    const state = reactive({ disabled: false })
    const wrapper = mount(() => (
      <TextArea
        suffix="S"
        disabled={state.disabled}
        onFocus={on('focus')}
        onBlur={on('blur')}
        onKeydown={on('keydown')}
        onKeyup={on('keyup')}
        onPressEnter={on('enter')}
        {...{ onCompositionstart: on('start'), onCompositionend: on('end'), onClick: on('click') }}
      />
    ))
    const textarea = wrapper.find('textarea')
    const focused = () => wrapper.find('.vc-textarea-affix-wrapper-focused').exists()
    await textarea.trigger('focus')
    expect(focused()).toBe(true)
    await textarea.trigger('keydown', { key: 'a' })
    await textarea.trigger('keyup', { key: 'a' })
    await textarea.trigger('keydown', { key: 'Enter' })
    await textarea.trigger('keydown', { key: 'Enter', isComposing: true })
    await textarea.trigger('compositionstart')
    await textarea.trigger('compositionend')
    await textarea.trigger('click')
    await textarea.trigger('blur')
    expect(focused()).toBe(false)
    expect(calls).toEqual(['focus', 'keydown', 'keyup', 'enter', 'keydown', 'keydown', 'start', 'end', 'click', 'blur'])

    await textarea.trigger('focus')
    state.disabled = true
    await nextTick()
    await nextTick()
    expect(focused()).toBe(false)
  })

  it('keeps a controlled value', async () => {
    const onChange = vi.fn()
    const wrapper = mount(TextArea, { props: { value: 'a', allowClear: true, onChange } })
    const element = wrapper.find('textarea').element
    await wrapper.find('textarea').setValue('ab')
    await nextTick()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(element.value).toBe('a')
    await wrapper.setProps({ value: 'c' })
    expect(element.value).toBe('c')
  })
})
