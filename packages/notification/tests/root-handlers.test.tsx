import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Notification from '../src/Notification'

// react-component/notification#429
describe('notification root mouse handlers', () => {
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

  it('forwards root mouse handlers once without losing hover pause', async () => {
    const onClose = vi.fn()
    const rootProps = { onMouseenter: vi.fn(), onMouseleave: vi.fn(), onClick: vi.fn() }
    const wrapper = mount(Notification, {
      props: { prefixCls: 'vc-notification', description: 'Task', duration: 1, onClose, props: rootProps },
    })
    const notice = wrapper.find('.vc-notification-notice')

    await notice.trigger('mouseenter')
    await notice.trigger('click')
    await vi.advanceTimersByTimeAsync(1100)
    expect(onClose).not.toHaveBeenCalled()
    await notice.trigger('mouseleave')
    expect(rootProps.onMouseenter).toHaveBeenCalledTimes(1)
    expect(rootProps.onClick).toHaveBeenCalledTimes(1)
    expect(rootProps.onMouseleave).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1100)
    expect(onClose).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('prefers explicit handlers over root handlers', async () => {
    const explicit = { onMouseEnter: vi.fn(), onMouseLeave: vi.fn(), onClick: vi.fn() }
    const rootProps = { onMouseenter: vi.fn(), onMouseleave: vi.fn(), onClick: vi.fn() }
    const wrapper = mount(Notification, {
      props: { prefixCls: 'vc-notification', duration: false, ...explicit, props: rootProps },
    })
    const notice = wrapper.find('.vc-notification-notice')

    await notice.trigger('mouseenter')
    await notice.trigger('click')
    await notice.trigger('mouseleave')
    Object.values(explicit).forEach(fn => expect(fn).toHaveBeenCalledTimes(1))
    Object.values(rootProps).forEach(fn => expect(fn).not.toHaveBeenCalled())
    wrapper.unmount()
  })

  it('does not send a synthetic root leave on unmount', async () => {
    const onMouseleave = vi.fn()
    const wrapper = mount(Notification, {
      props: { prefixCls: 'vc-notification', duration: false, props: { onMouseleave } },
    })

    await wrapper.find('.vc-notification-notice').trigger('mouseenter')
    wrapper.unmount()
    expect(onMouseleave).not.toHaveBeenCalled()
  })
})
