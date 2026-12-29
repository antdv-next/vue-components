import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import TextArea from '../src/TextArea'

describe('textarea IME composition guard', () => {
  function startComposition(value: string) {
    const onChange = vi.fn()
    const wrapper = mount(TextArea, { props: { value, onChange } })
    const el = wrapper.find('textarea').element
    el.dispatchEvent(new CompositionEvent('compositionstart'))
    return { el, wrapper, onChange }
  }

  it('waits for compositionend when a delayed trim matches the current draft', async () => {
    const { el, wrapper, onChange } = startComposition('班c ')
    el.value = '班c'
    el.dispatchEvent(new InputEvent('input', { isComposing: true }))
    await wrapper.setProps({ value: '班c' })

    el.value = '班ci'
    await wrapper.setProps({ placeholder: 'updated' })
    el.dispatchEvent(new InputEvent('input', { isComposing: true }))
    expect(el.value).toBe('班ci')
    expect(onChange).not.toHaveBeenCalled()

    el.value = '班次'
    el.dispatchEvent(new CompositionEvent('compositionend'))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].target.value).toBe('班次')
  })

  it('keeps the native draft when enabling changeOnComposing after a matching update', async () => {
    const { el, wrapper, onChange } = startComposition('班')
    el.value = '班c'
    await wrapper.setProps({ value: '班c' })
    el.value = '班ci'
    el.dispatchEvent(new InputEvent('input', { isComposing: true }))
    await wrapper.setProps({ changeOnComposing: true })
    expect(el.value).toBe('班ci')
    expect(onChange).not.toHaveBeenCalled()

    el.value = '班次'
    el.dispatchEvent(new InputEvent('input', { isComposing: true }))
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('accepts plain input when a form reset skips compositionend', async () => {
    const { el, wrapper, onChange } = startComposition('班')
    el.value = '班ci'
    el.dispatchEvent(new InputEvent('input', { isComposing: true }))
    // The native reset and the controlled value change in the same tick.
    el.value = ''
    await wrapper.setProps({ value: '' })

    el.value = 'z'
    el.dispatchEvent(new InputEvent('input'))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].target.value).toBe('z')
  })

  it('emits plain input after a reset to the unchanged value skips compositionend', async () => {
    const { el, onChange } = startComposition('a')
    el.value = 'aci'
    el.dispatchEvent(new InputEvent('input', { isComposing: true }))
    // The controlled value is still 'a', so no prop update clears the draft.
    el.value = 'a'

    el.value = 'ab'
    el.dispatchEvent(new InputEvent('input', { isComposing: false }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].target.value).toBe('ab')

    await nextTick()
    el.value = 'ac'
    el.dispatchEvent(new InputEvent('input', { isComposing: false }))
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it.each(['', 'a'])('applies exceedFormatter in lazy mode after a reset to "%s" skips compositionend', async (resetValue) => {
    const onChange = vi.fn()
    const wrapper = mount(TextArea, {
      props: {
        value: 'a',
        valueModifiers: { lazy: true },
        count: { max: 3, exceedFormatter: (val: string, { max }: { max: number }) => val.slice(0, max) },
        onChange,
      },
    })
    const el = wrapper.find('textarea').element
    el.dispatchEvent(new CompositionEvent('compositionstart'))
    el.value = 'aci'
    el.dispatchEvent(new InputEvent('input', { isComposing: true }))
    el.value = resetValue
    await wrapper.setProps({ value: resetValue })

    el.value = 'abcdef'
    el.dispatchEvent(new InputEvent('input', { isComposing: false }))
    expect(el.value).toBe('abc')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('ignores a composing input that arrives after a parent replacement', async () => {
    const { el, wrapper, onChange } = startComposition('班')
    el.value = '班c'
    await wrapper.setProps({ value: '新' })
    el.dispatchEvent(new InputEvent('input', { isComposing: true }))
    expect(onChange).not.toHaveBeenCalled()

    el.value = '新z'
    el.dispatchEvent(new InputEvent('input'))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].target.value).toBe('新z')
  })

  it('does not deduplicate a second edit that had no compositionstart', async () => {
    const { el, onChange } = startComposition('')
    el.value = '次'
    el.dispatchEvent(new CompositionEvent('compositionend'))
    await nextTick()
    expect(el.value).toBe('')

    el.value = 'ci'
    el.dispatchEvent(new InputEvent('input', { isComposing: true }))
    expect(onChange).toHaveBeenCalledTimes(1)
    el.value = '次'
    el.dispatchEvent(new CompositionEvent('compositionend'))
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('preserves the draft across a render until the parent replaces the value', async () => {
    const onChange = vi.fn()
    const wrapper = mount(TextArea, { props: { value: '班', onChange } })
    const field = wrapper.find('textarea')

    await field.trigger('compositionstart')
    field.element.value = '班ci'
    await field.trigger('input')
    await wrapper.setProps({ placeholder: 'updated' })
    expect(field.element.value).toBe('班ci')

    await wrapper.setProps({ value: '新' })
    await field.trigger('compositionend')
    expect(field.element.value).toBe('新')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('accepts input after clearing a draft without a compositionend event', async () => {
    const onChange = vi.fn()
    const wrapper = mount(TextArea, { props: { defaultValue: '班', allowClear: true, onChange } })
    const field = wrapper.find('textarea')
    await field.trigger('compositionstart')
    field.element.value = '班ci'
    await field.trigger('input')
    await wrapper.find('button').trigger('click')
    expect(field.element.value).toBe('')

    field.element.value = 'z'
    await field.trigger('input')
    expect(onChange.mock.calls.map(([event]) => event.target.value)).toEqual(['', 'z'])
  })

  it.each([true, false])('keeps the next draft while the previous edit settles (accepted: %s)', async (accept) => {
    const wrapper = mount(TextArea, { props: { value: '' } })
    const el = wrapper.find('textarea').element

    el.dispatchEvent(new CompositionEvent('compositionstart'))
    el.value = '班'
    el.dispatchEvent(new CompositionEvent('compositionend'))
    if (accept) {
      void wrapper.setProps({ value: '班' })
    }
    el.dispatchEvent(new CompositionEvent('compositionstart'))
    el.value = '班ci'
    el.dispatchEvent(new Event('input'))
    await nextTick()
    expect(el.value).toBe('班ci')

    // Cancel the second composition.
    el.value = '班'
    el.dispatchEvent(new CompositionEvent('compositionend'))
    await nextTick()
    expect(el.value).toBe(accept ? '班' : '')
  })

  it('should NOT trigger onChange during composition by default', async () => {
    const onChange = vi.fn()
    const wrapper = mount(TextArea, {
      props: { onChange },
    })
    const textarea = wrapper.find('textarea')

    // Simulate IME composition
    await textarea.trigger('compositionstart')

    const el = textarea.element as HTMLTextAreaElement
    el.value = 'h'
    await textarea.trigger('input')
    el.value = 'he'
    await textarea.trigger('input')
    el.value = 'hei'
    await textarea.trigger('input')

    // During composition, onChange should not be called
    expect(onChange).not.toHaveBeenCalled()

    // compositionend with final value
    el.value = '黑'
    await textarea.trigger('compositionend')
    await nextTick()

    // Only one call with the final value
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('should trigger onChange during composition when changeOnComposing is true', async () => {
    const onChange = vi.fn()
    const wrapper = mount(TextArea, {
      props: { onChange, changeOnComposing: true },
    })
    const textarea = wrapper.find('textarea')

    await textarea.trigger('compositionstart')

    const el = textarea.element as HTMLTextAreaElement
    el.value = 'h'
    await textarea.trigger('input')
    el.value = 'he'
    await textarea.trigger('input')
    el.value = 'hei'
    await textarea.trigger('input')

    // With changeOnComposing=true, onChange fires on every input during composition
    expect(onChange).toHaveBeenCalledTimes(3)

    el.value = '黑'
    await textarea.trigger('compositionend')
    await nextTick()

    // compositionend skips triggerChange when changeOnComposing is true
    // (the input event before compositionend already handled the final value)
    expect(onChange).toHaveBeenCalledTimes(3)
  })

  it('should dedup Firefox compositionend→input sequence (default mode)', async () => {
    const onChange = vi.fn()
    const wrapper = mount(TextArea, {
      props: { onChange },
    })
    const textarea = wrapper.find('textarea')
    const el = textarea.element as HTMLTextAreaElement

    await textarea.trigger('compositionstart')
    el.value = 'h'
    await textarea.trigger('input')
    el.value = 'hei'
    await textarea.trigger('input')

    expect(onChange).not.toHaveBeenCalled()

    // Firefox: compositionend first
    el.value = '黑'
    await textarea.trigger('compositionend')
    await nextTick()
    expect(onChange).toHaveBeenCalledTimes(1)

    // Firefox: then input with same value — should be deduped
    await textarea.trigger('input')
    await nextTick()
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('should trigger onChange normally for non-IME input', async () => {
    const onChange = vi.fn()
    const wrapper = mount(TextArea, {
      props: { onChange },
    })
    const textarea = wrapper.find('textarea')
    const el = textarea.element as HTMLTextAreaElement

    // Normal typing (no composition)
    el.value = 'a'
    await textarea.trigger('input')
    el.value = 'ab'
    await textarea.trigger('input')

    expect(onChange).toHaveBeenCalledTimes(2)
  })
})
