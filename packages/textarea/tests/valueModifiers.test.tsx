import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import TextArea from '../src/TextArea'

describe('textarea value modifiers', () => {
  it('keeps immediate updates without lazy', async () => {
    const onChange = vi.fn()
    const wrapper = mount(TextArea, {
      props: {
        onChange,
        valueModifiers: { trim: true },
      },
    })

    await wrapper.find('textarea').setValue(' test ')

    expect(onChange).toHaveBeenCalledTimes(1)
    expect((onChange.mock.calls[0][0].target as HTMLTextAreaElement).value).toBe(' test ')
  })

  it('keeps the draft value and commits on native change with lazy', async () => {
    const onChange = vi.fn()
    const wrapper = mount(TextArea, {
      props: {
        onChange,
        value: '',
        valueModifiers: { trim: true, lazy: true },
      },
    })
    const textarea = wrapper.find('textarea')

    textarea.element.value = ' test '
    await textarea.trigger('input')

    expect(textarea.element.value).toBe(' test ')
    expect(onChange).not.toHaveBeenCalled()

    await textarea.trigger('change')

    expect(onChange).toHaveBeenCalledTimes(1)
    expect((onChange.mock.calls[0][0].target as HTMLTextAreaElement).value).toBe(' test ')
  })

  it('does not commit an IME result until native change with lazy', async () => {
    const onChange = vi.fn()
    const wrapper = mount(TextArea, {
      props: {
        onChange,
        value: '',
        valueModifiers: { lazy: true },
      },
    })
    const textarea = wrapper.find('textarea')
    const textareaElement = textarea.element as HTMLTextAreaElement

    await textarea.trigger('compositionstart')
    textareaElement.value = 'hai'
    await textarea.trigger('input')
    textareaElement.value = '嗨'
    await textarea.trigger('compositionend')
    await nextTick()

    expect(onChange).not.toHaveBeenCalled()

    await textarea.trigger('change')
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('commits clear immediately with lazy', async () => {
    const onChange = vi.fn()
    const wrapper = mount(TextArea, {
      props: {
        allowClear: true,
        defaultValue: 'test',
        onChange,
        valueModifiers: { lazy: true },
      },
    })

    await wrapper.find('button').trigger('click')

    expect(wrapper.find('textarea').element.value).toBe('')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect((onChange.mock.calls[0][0].target as HTMLTextAreaElement).value).toBe('')
  })

  it('does not forward valueModifiers to the native textarea', () => {
    const wrapper = mount(TextArea, {
      props: {
        valueModifiers: { trim: true, lazy: true },
      },
    })

    expect(wrapper.find('textarea').attributes('valuemodifiers')).toBeUndefined()
  })
})
