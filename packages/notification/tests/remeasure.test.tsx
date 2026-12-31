import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Notifications from '../src/Notifications'

async function flush() {
  for (let i = 0; i < 4; i += 1)
    await nextTick()
}

// react-component/notification#433
describe('notification remeasure', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('remeasures a notice when its content changes under the same key', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.textContent === 'longer' ? 40 : 20
      })
    const wrapper = mount(Notifications, { props: { container: document.body }, attachTo: document.body })
    wrapper.vm.open({ key: 'first', description: 'first', duration: false })
    wrapper.vm.open({ key: 'second', description: 'short', duration: false })
    await flush()

    const list = document.querySelector<HTMLElement>('.vc-notification-list-content')!
    const notices = () => Array.from(list.querySelectorAll<HTMLElement>('.vc-notification-notice'))
    const first = notices().find(node => node.textContent === 'first')!
    expect(list.style.height).toBe('40px')
    expect(first.style.getPropertyValue('--notification-y')).toBe('20px')

    wrapper.vm.open({ key: 'second', description: 'longer', duration: false })
    await flush()
    expect(list.style.height).toBe('60px')
    expect(first.style.getPropertyValue('--notification-y')).toBe('40px')
    wrapper.unmount()
  })
})
