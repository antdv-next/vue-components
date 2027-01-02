import type { NotificationAPI, NotificationConfig } from '../src'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import { useNotification } from '../src'

// react-component/notification#434
describe('notification pauseOnFocus', () => {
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

  const flush = async () => {
    await nextTick()
    await nextTick()
  }
  const step = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms)
    await flush()
  }
  const notice = () => document.querySelector<HTMLElement>('.vc-notification-notice')!
  const buttons = () => Array.from(notice().querySelectorAll<HTMLButtonElement>('button'))
  const hover = async (type: 'mouseenter' | 'mouseleave') => {
    notice().dispatchEvent(new MouseEvent(type))
    await flush()
  }

  async function setup(config: NotificationConfig) {
    let api!: NotificationAPI
    const wrapper = mount(
      defineComponent(() => {
        const [notificationApi, holder] = useNotification(config)
        api = notificationApi
        return () => <div>{holder()}</div>
      }),
      { attachTo: document.body },
    )
    await flush()
    return {
      wrapper,
      open: async (noticeConfig: Parameters<NotificationAPI['open']>[0]) => {
        api.open(noticeConfig)
        await flush()
      },
    }
  }

  it('continues auto-close while an action is focused by default', async () => {
    const onClose = vi.fn()
    const { wrapper, open } = await setup({ duration: 1 })
    await open({ actions: <button>Details</button>, onClose })

    await step(400)
    buttons()[0].focus()
    expect(document.activeElement).toBe(buttons()[0])
    await step(500)
    expect(onClose).not.toHaveBeenCalled()
    await step(200)
    expect(onClose).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('pauses across focused actions until hover and focus both end', async () => {
    const onClose = vi.fn()
    const rootProps = { onFocusCapture: vi.fn(), onBlurCapture: vi.fn() }
    const { wrapper, open } = await setup({ duration: 1, pauseOnFocus: true })
    await open({
      actions: [<button>First</button>, <button>Next</button>],
      onClose,
      props: rootProps as any,
    })
    const [first, next] = buttons()

    await step(400)
    first.focus()
    await hover('mouseenter')
    await hover('mouseleave')
    await step(1500)
    expect(onClose).not.toHaveBeenCalled()

    next.focus()
    await step(1500)
    expect(onClose).not.toHaveBeenCalled()

    await hover('mouseenter')
    next.blur()
    await step(1500)
    expect(onClose).not.toHaveBeenCalled()
    expect(rootProps.onFocusCapture).toHaveBeenCalledTimes(2)
    expect(rootProps.onBlurCapture).toHaveBeenCalledTimes(2)

    await hover('mouseleave')
    await step(500)
    expect(onClose).not.toHaveBeenCalled()
    await step(200)
    expect(onClose).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('stays paused when mouse leave transfers focus to an action in the same event', async () => {
    const onClose = vi.fn()
    const { wrapper, open } = await setup({ duration: 1, pauseOnFocus: true })
    await open({
      actions: <button>Details</button>,
      onMouseLeave: () => buttons()[0].focus(),
      onClose,
    })

    await step(400)
    await hover('mouseenter')
    await hover('mouseleave')
    expect(document.activeElement).toBe(buttons()[0])
    await step(1500)
    expect(onClose).not.toHaveBeenCalled()

    buttons()[0].blur()
    await step(500)
    expect(onClose).not.toHaveBeenCalled()
    await step(200)
    expect(onClose).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('resumes when a same-key update removes the focused action', async () => {
    const onClose = vi.fn()
    const { wrapper, open } = await setup({ duration: 1, pauseOnHover: false })
    const config = { key: 'job', onClose, pauseOnFocus: true }
    await open({ ...config, actions: <button>Cancel</button> })
    buttons()[0].focus()
    await step(1500)
    expect(onClose).not.toHaveBeenCalled()

    await open({ ...config, description: 'Complete' })
    await step(1100)
    expect(onClose).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('resumes when an action removes itself without updating the notice', async () => {
    const onClose = vi.fn()
    const Action = defineComponent(() => {
      const visible = ref(true)
      return () => visible.value
        ? <button onClick={() => { visible.value = false }}>Done</button>
        : null
    })
    const { wrapper, open } = await setup({ duration: 1, pauseOnFocus: true })
    await open({ actions: <Action />, onClose })
    buttons()[0].focus()
    await step(1500)
    expect(onClose).not.toHaveBeenCalled()

    buttons()[0].click()
    await flush()
    await step(1100)
    expect(onClose).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('lets one notice opt out of the default focus pause', async () => {
    const onClose = vi.fn()
    const { wrapper, open } = await setup({ duration: 1, pauseOnFocus: true })
    await open({ pauseOnFocus: false, actions: <button>Details</button>, onClose })
    buttons()[0].focus()
    await step(1100)
    expect(onClose).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
})
