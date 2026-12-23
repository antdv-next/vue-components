import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import InputNumber from '../src'
import StepHandler from '../src/StepHandler.vue'

describe('input-number step', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  // react-component/input-number#764
  it.each([
    ['readOnly', { readOnly: true }],
    ['disabled', { disabled: true }],
  ])('%s should not trigger onStep', async (_, extraProps) => {
    const onStep = vi.fn()
    const onChange = vi.fn()
    const wrapper = mount(InputNumber, {
      props: { defaultValue: 1, onStep, onChange, ...extraProps },
      attachTo: document.body,
    })

    await wrapper.find('.vc-input-number-action-up').trigger('mousedown')
    await wrapper.find('.vc-input-number-action-down').trigger('mousedown')
    await wrapper.find('input').trigger('keydown', { key: 'ArrowUp' })
    await wrapper.find('input').trigger('keydown', { key: 'ArrowDown' })

    expect(onStep).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
    expect(wrapper.find('input').element.value).toBe('1')
  })

  it('still triggers onStep when editable', async () => {
    const onStep = vi.fn()
    const wrapper = mount(InputNumber, {
      props: { defaultValue: 1, onStep },
      attachTo: document.body,
    })

    await wrapper.find('input').trigger('keydown', { key: 'ArrowUp' })
    expect(onStep).toHaveBeenCalledTimes(1)
    expect(onStep.mock.calls[0]![0]).toBe(2)
  })

  // It can be imported on its own, from `dist/StepHandler`
  it('passes attributes on to the element of a handler', async () => {
    const onClick = vi.fn()
    const wrapper = mount(() => <StepHandler prefixCls="p" action="up" onStep={() => {}} class="own" data-id="1" {...{ onClick }} />)
    expect(wrapper.element.className).toBe('p-action p-action-up own')
    expect(wrapper.attributes('data-id')).toBe('1')
    await wrapper.trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
