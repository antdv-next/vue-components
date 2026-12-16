import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import TreeSelect from '../src'

it('passes focus options to the input', () => {
  const wrapper = mount(TreeSelect, { attachTo: document.body })
  const focus = vi.spyOn(wrapper.get('input').element, 'focus')

  ;(wrapper.vm as any).focus({ preventScroll: true })
  expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true })
  wrapper.unmount()
})
