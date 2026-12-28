import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Dialog from '../src'

// react-component/dialog#602
describe('dialog close icon with an object `closable`', () => {
  async function renderDialog(props: Record<string, any>) {
    const wrapper = mount(Dialog, { props: { visible: true, getContainer: false, ...props } as any })
    await nextTick()
    return wrapper
  }

  it('keeps the default icon when only button attributes are supplied', async () => {
    const wrapper = await renderDialog({ closable: { 'aria-label': 'Dismiss' } })
    expect(wrapper.find('.vc-dialog-close').attributes('aria-label')).toBe('Dismiss')
    expect(wrapper.find('.vc-dialog-close-x').exists()).toBe(true)
    wrapper.unmount()
  })

  it('uses the top-level icon unless `closable` specifies one', async () => {
    const wrapper = await renderDialog({ closeIcon: 'custom', closable: { disabled: true } })
    const button = wrapper.find('.vc-dialog-close')
    expect(button.text()).toBe('custom')
    expect(button.attributes('disabled')).toBeDefined()

    await wrapper.setProps({ closable: { closeIcon: 'override' } } as any)
    expect(button.text()).toBe('override')

    await wrapper.setProps({ closable: { closeIcon: null } } as any)
    expect(button.text()).toBe('')
    expect(button.element.childElementCount).toBe(0)
    wrapper.unmount()
  })
})
