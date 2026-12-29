import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Drawer from '../src'

// react-component/drawer#640
describe('drawer panel focus', () => {
  it('forwards focus events from the drawer panel', async () => {
    const onFocus = vi.fn()
    const wrapper = mount(Drawer, {
      attachTo: document.body,
      props: { open: true, autoFocus: false, mask: false, getContainer: false, onFocus },
      slots: { default: () => <input /> },
    })
    await nextTick()

    const input = wrapper.find('input').element
    input.focus()

    expect(onFocus).toHaveBeenCalledTimes(1)
    expect(onFocus.mock.calls[0][0].target).toBe(input)

    wrapper.unmount()
  })
})
