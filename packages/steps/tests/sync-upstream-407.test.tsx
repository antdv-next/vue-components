import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Steps from '../src'

// react-component/steps#407
describe('steps rendered as native buttons', () => {
  it('keeps button items out of form submission and disables them natively', async () => {
    const onChange = vi.fn()
    const onSubmit = vi.fn((event: Event) => event.preventDefault())
    const wrapper = mount(() => (
      <form onSubmit={onSubmit}>
        <Steps
          components={{ item: 'button' }}
          items={[{ title: 'First' }, { title: 'Next' }, { title: 'Locked', disabled: true }]}
          onChange={onChange}
        />
      </form>
    ), { attachTo: document.body })

    const [, next, locked] = wrapper.findAll<HTMLButtonElement>('button')
    next.element.click()
    locked.element.click()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(1)
    expect(onSubmit).not.toHaveBeenCalled()
    expect(next.element.type).toBe('button')
    expect(next.element.disabled).toBe(false)
    expect(locked.element.disabled).toBe(true)
    wrapper.unmount()
  })

  it('does not add button attributes to other elements', () => {
    const wrapper = mount(() => <Steps items={[{ title: 'Locked', disabled: true }]} />)
    const item = wrapper.find('.vc-steps-item')
    expect(item.attributes('type')).toBeUndefined()
    expect(item.attributes('disabled')).toBeUndefined()
  })
})
