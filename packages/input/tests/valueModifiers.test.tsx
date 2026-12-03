import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import Input from '../src/input'

describe('input value modifiers', () => {
  it('keeps immediate updates without lazy', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Input, {
      props: {
        onChange,
        valueModifiers: { trim: true },
      },
    })

    await wrapper.find('input').setValue(' test ')

    expect(onChange).toHaveBeenCalledTimes(1)
    expect((onChange.mock.calls[0][0].target as HTMLInputElement).value).toBe(' test ')
  })

  it('keeps the draft value and commits on native change with lazy', async () => {
    const onChange = vi.fn()
    let committedValue = ''
    const wrapper = mount(Input, {
      props: {
        onChange: (event: Event) => {
          committedValue = (event.target as HTMLInputElement).value
          onChange(event)
        },
        value: '',
        valueModifiers: { trim: true, lazy: true },
      },
    })
    const input = wrapper.find('input')

    input.element.value = ' test '
    await input.trigger('input')

    expect(input.element.value).toBe(' test ')
    expect(onChange).not.toHaveBeenCalled()

    await input.trigger('change')

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(committedValue).toBe(' test ')
  })

  it('does not commit an IME result until native change with lazy', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Input, {
      props: {
        onChange,
        value: '',
        valueModifiers: { lazy: true },
      },
    })
    const input = wrapper.find('input')
    const inputElement = input.element as HTMLInputElement

    await input.trigger('compositionstart')
    inputElement.value = 'hei'
    await input.trigger('input')
    inputElement.value = '黑'
    await input.trigger('compositionend')
    await nextTick()

    expect(onChange).not.toHaveBeenCalled()

    await input.trigger('change')
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('commits clear immediately with lazy', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Input, {
      props: {
        allowClear: true,
        defaultValue: 'test',
        onChange,
        valueModifiers: { lazy: true },
      },
    })

    await wrapper.find('button').trigger('click')

    expect(wrapper.find('input').element.value).toBe('')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect((onChange.mock.calls[0][0].target as HTMLInputElement).value).toBe('')
  })

  it('does not forward valueModifiers to the native input', () => {
    const wrapper = mount(Input, {
      props: {
        valueModifiers: { trim: true, lazy: true },
      },
    })

    expect(wrapper.find('input').attributes('valuemodifiers')).toBeUndefined()
  })

  it('resyncs a controlled draft when trim commits the original value', async () => {
    const value = ref('test')
    const wrapper = mount(() => h(Input, {
      value: value.value,
      valueModifiers: { trim: true, lazy: true },
      onChange: (e: Event) => {
        value.value = (e.target as HTMLInputElement).value.trim()
      },
    }))
    const input = wrapper.find('input')

    input.element.value = 'test '
    await input.trigger('input')
    await input.trigger('change')
    await nextTick()

    expect(value.value).toBe('test')
    expect(input.element.value).toBe('test')
  })
})
