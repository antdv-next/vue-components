import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { nextTick, shallowRef } from 'vue'
import Dropdown from '../src'

// react-component/dropdown#278
it('uses the latest onOpenChange when Escape is pressed after a rerender', async () => {
  const previous = vi.fn()
  const current = vi.fn()
  const onOpenChange = shallowRef(previous)
  const wrapper = mount(() => (
    <Dropdown open overlay={<div>menu</div>} onOpenChange={onOpenChange.value}>
      <button>open</button>
    </Dropdown>
  ), { attachTo: document.body })
  await nextTick()

  onOpenChange.value = current
  await nextTick()
  window.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 27 } as any))
  expect(current).toHaveBeenCalledTimes(1)
  expect(current).toHaveBeenCalledWith(false)
  expect(previous).not.toHaveBeenCalled()
  wrapper.unmount()
})
