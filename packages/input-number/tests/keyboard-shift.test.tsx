import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import InputNumber from '../src'

// react-component/input-number#768
describe('input-number shift stepping', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('uses the regular step after Shift is released outside the input', async () => {
    const onChange = vi.fn()
    const onStep = vi.fn()
    const wrapper = mount(() => (
      <div>
        <button type="button">Previous field</button>
        <InputNumber defaultValue={10} onChange={onChange} onStep={onStep} />
      </div>
    ), { attachTo: document.body })

    const input = wrapper.find('input')
    const previous = wrapper.find('button')

    await input.trigger('focus')
    await input.trigger('keydown', { key: 'Tab', shiftKey: true })
    await input.trigger('blur', { relatedTarget: previous.element })
    await previous.trigger('keyup', { key: 'Shift' })

    await wrapper.find('.vc-input-number-action-up').trigger('mousedown')
    await wrapper.find('.vc-input-number-action-up').trigger('mouseup')

    expect(onChange).toHaveBeenCalledWith(11)
    expect(onStep).toHaveBeenCalledWith(11, { offset: 1, type: 'up', emitter: 'handler' })
  })

  it('reports the original Shift offset when onChange blurs the input', async () => {
    const inputRef = ref<any>()
    const onStep = vi.fn()
    const onBlur = vi.fn()
    const wrapper = mount(() => (
      <InputNumber
        ref={inputRef}
        defaultValue={10}
        changeOnBlur={false}
        onChange={() => inputRef.value.blur()}
        onBlur={onBlur}
        onStep={onStep}
      />
    ), { attachTo: document.body })

    const input = wrapper.find('input')
    input.element.focus()
    await input.trigger('keydown', { key: 'ArrowUp', shiftKey: true })

    expect(onBlur).toHaveBeenCalledTimes(1)
    expect(onStep).toHaveBeenCalledWith(20, { offset: '10', type: 'up', emitter: 'keyboard' })
  })
})
