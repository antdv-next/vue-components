import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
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
    let committedValue = ''
    const wrapper = mount(TextArea, {
      props: {
        onChange: (event: Event) => {
          committedValue = (event.target as HTMLTextAreaElement).value
          onChange(event)
        },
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
    expect(committedValue).toBe(' test ')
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

  it('forwards the consumer onInput callback', async () => {
    const onInput = vi.fn()
    const wrapper = mount(TextArea, {
      props: {
        onInput,
      },
    })

    await wrapper.find('textarea').setValue('a')

    expect(onInput).toHaveBeenCalledTimes(1)
  })

  it('resyncs a controlled draft when trim commits the original value', async () => {
    const value = ref('test')
    const wrapper = mount(() => h(TextArea, {
      value: value.value,
      valueModifiers: { trim: true, lazy: true },
      onChange: (e: Event) => {
        value.value = (e.target as HTMLTextAreaElement).value.trim()
      },
    }))
    const textarea = wrapper.find('textarea')

    textarea.element.value = 'test '
    await textarea.trigger('input')
    await textarea.trigger('change')
    await nextTick()

    expect(value.value).toBe('test')
    expect(textarea.element.value).toBe('test')
  })
})
