import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Dialog from '../src'

function pressEscape(target: Element) {
  target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
}

// react-component/dialog#604
describe('dialog escape', () => {
  it('keeps the dialog open when a child handles Escape', async () => {
    const onClose = vi.fn()
    const wrapper = mount(() => (
      <Dialog visible onClose={onClose}>
        <input class="child" onKeydown={(event: KeyboardEvent) => event.preventDefault()} />
      </Dialog>
    ), { attachTo: document.body })
    await nextTick()

    pressEscape(document.querySelector('.child')!)
    expect(onClose).not.toHaveBeenCalled()

    pressEscape(document.querySelector('[role="dialog"]')!)
    expect(onClose).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
})
