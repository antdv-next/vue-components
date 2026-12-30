import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Notifications from '../src/Notifications'

// react-component/notification#425
describe('notification timer while leaving', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
      cb => setTimeout(() => cb(0), 16) as any,
    )
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(id => clearTimeout(id as any))
  })

  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
    vi.useRealTimers()
  })

  // An explicit duration keeps the leaving node mounted without real CSS transitions
  function mountList() {
    return mount(Notifications, {
      props: { container: document.body, motion: { name: 'fade', duration: 2000 } as any },
      attachTo: document.body,
      global: { stubs: { 'transition-group': false } },
    })
  }

  const flush = async () => {
    await nextTick()
    await nextTick()
  }
  const notices = () => Array.from(document.querySelectorAll<HTMLElement>('.vc-notification-notice'))

  it('does not close a second time during leave motion', async () => {
    const onClose = vi.fn()
    const onButtonClose = vi.fn()
    const wrapper = mountList()
    wrapper.vm.open({
      key: 'notice',
      duration: 0.1,
      pauseOnHover: false,
      description: 'Notice',
      closable: { onClose: onButtonClose },
      onClose,
    })
    await flush()
    document.querySelector<HTMLButtonElement>('.vc-notification-notice-close')!.click()
    await flush()
    await vi.advanceTimersByTimeAsync(200)

    expect(notices()).toHaveLength(1)
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onButtonClose).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('gives a same-key notice a full duration when reopened during leave', async () => {
    const onClose = vi.fn()
    const wrapper = mountList()
    const notice = { key: 'same', duration: 1, onClose }
    wrapper.vm.open({ ...notice, description: 'First' })
    await flush()
    await vi.advanceTimersByTimeAsync(600)
    wrapper.vm.close('same')
    await flush()
    await vi.advanceTimersByTimeAsync(100)
    expect(notices()[0]?.textContent).toContain('First')

    wrapper.vm.open({ ...notice, description: 'Reopened' })
    await flush()
    await vi.advanceTimersByTimeAsync(980)
    expect(notices().some(el => el.textContent?.includes('Reopened'))).toBe(true)
    expect(onClose).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(80)
    expect(onClose).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(2100)
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(notices()).toHaveLength(0)
    wrapper.unmount()
  })

  it('keeps a replacement in another placement when the old timer expires', async () => {
    const onClose = vi.fn()
    const wrapper = mountList()
    wrapper.vm.open({ key: 'same', description: 'Old', duration: 0.1, onClose })
    await flush()
    wrapper.vm.open({ key: 'same', description: 'New', placement: 'bottomLeft', duration: 0 })
    await flush()
    await vi.advanceTimersByTimeAsync(200)
    expect(onClose).not.toHaveBeenCalled()
    expect(notices().some(el => el.textContent?.includes('New'))).toBe(true)
    wrapper.unmount()
  })
})
