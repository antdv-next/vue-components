import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Notification from '../src/Notification.vue'

describe('notification render count', () => {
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
    vi.useRealTimers()
  })

  it('does not render on every frame without a progress bar', async () => {
    const onClose = vi.fn()
    const onVnodeUpdated = vi.fn()
    mount(Notification, {
      props: { prefixCls: 'vc-notification', title: 'Notice', duration: 1, onClose, onVnodeUpdated } as any,
    })

    await vi.advanceTimersByTimeAsync(900)
    expect(onVnodeUpdated).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(200)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('shows the elapsed progress when the bar is turned on later', async () => {
    const wrapper = mount(Notification, {
      props: { prefixCls: 'vc-notification', title: 'Notice', duration: 1, showProgress: false },
    })
    const value = () => Number(wrapper.find('progress').attributes('value'))

    await vi.advanceTimersByTimeAsync(480)
    await wrapper.setProps({ showProgress: true })
    const half = value()
    expect(half).toBeGreaterThan(45)
    expect(half).toBeLessThan(60)

    await vi.advanceTimersByTimeAsync(240)
    expect(value()).toBeLessThan(half - 15)
  })
})
