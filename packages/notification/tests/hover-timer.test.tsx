import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Notification from '../src/Notification.vue'
import Notifications from '../src/Notifications.vue'

// react-component/notification#423
describe('notification hover timer sync', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
      cb => setTimeout(() => cb(0), 16) as any,
    )
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(id =>
      clearTimeout(id as any),
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
    vi.useRealTimers()
  })

  function mountList() {
    return mount(Notifications, {
      props: { container: document.body },
      attachTo: document.body,
    })
  }

  const notice = () => document.querySelector<HTMLElement>('.vc-notification-notice')

  it('pauses before the next frame can close a notice during mouse enter', async () => {
    const onClose = vi.fn()
    const wrapper = mount(Notification, {
      props: {
        prefixCls: 'vc-notification',
        duration: 1,
        onClose,
        onMouseEnter: () => vi.advanceTimersByTime(100),
      },
    })

    await vi.advanceTimersByTimeAsync(950)
    await wrapper.find('.vc-notification-notice').trigger('mouseenter')
    expect(onClose).not.toHaveBeenCalled()
  })

  it.each([false, true])(
    'handles mouse enter and leave in one tick with forced hovering set to %s',
    async (hovering) => {
      const onClose = vi.fn()
      const wrapper = mount(Notification, {
        props: {
          prefixCls: 'vc-notification',
          duration: 1,
          hovering,
          onClose,
        },
      })
      const el = wrapper.find('.vc-notification-notice').element
      el.dispatchEvent(new MouseEvent('mouseenter'))
      el.dispatchEvent(new MouseEvent('mouseleave'))
      await nextTick()
      await vi.advanceTimersByTimeAsync(1100)

      expect(onClose).toHaveBeenCalledTimes(hovering ? 0 : 1)
    },
  )

  it('resumes a hovered notice when pauseOnHover is disabled', async () => {
    const wrapper = mountList()
    const config = { key: 'upload', description: 'Uploading', duration: 1 }

    wrapper.vm.open(config)
    await nextTick()
    await nextTick()
    notice()!.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()

    wrapper.vm.open({ ...config, pauseOnHover: false })
    await nextTick()
    await vi.advanceTimersByTimeAsync(1100)
    await nextTick()

    expect(notice()).toBeNull()
  })

  it('keeps a hovered notice paused when its duration changes', async () => {
    const wrapper = mountList()
    const config = { key: 'upload', description: 'Uploading', duration: 0 }

    wrapper.vm.open(config)
    await nextTick()
    await nextTick()
    notice()!.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()

    wrapper.vm.open({ ...config, description: 'Done', duration: 1 })
    await nextTick()
    await vi.advanceTimersByTimeAsync(1100)
    await nextTick()

    expect(notice()?.textContent).toContain('Done')
    notice()!.dispatchEvent(new MouseEvent('mouseleave'))
    await nextTick()
    await vi.advanceTimersByTimeAsync(1100)
    await nextTick()
    expect(notice()).toBeNull()
  })
})
