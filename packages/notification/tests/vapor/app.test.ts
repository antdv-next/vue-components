import createNode from '@v-c/util/dist/createNode'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import { Notification, NotificationList } from '../../src'
import Counter from './Counter.vue'
import Host from './Host.vue'
import Wrapper from './Wrapper.vue'

const notices = () => Array.from(document.querySelectorAll<HTMLElement>('.n-notice'))
const texts = () => notices().map(el => el.textContent)

async function flush() {
  await nextTick()
  await nextTick()
}

/** jsdom has no layout, so the text of a notice stands for its height. */
function mockSize() {
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return Number(this.textContent)
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('notification in a plain Vapor app', () => {
  it('opens, updates and closes notices through the holder', async () => {
    const onAllRemoved = vi.fn()
    const { instance } = mountVapor(Host, { show: true, config: { prefixCls: 'n', duration: false, onAllRemoved } })
    instance.open({ key: 'a', title: 'a' })
    instance.open({ key: 'b', title: 'b', placement: 'bottom' })
    await flush()
    expect(texts()).toEqual(['a', 'b'])
    expect(document.querySelector('.n-bottom')!.parentElement).toBe(document.body)

    const [first] = notices()
    instance.open({ key: 'a', title: 'c', description: 'd' })
    await flush()
    expect(texts()).toEqual(['cd', 'b'])
    expect(notices()[0]).toBe(first)

    instance.close('b')
    await vi.waitFor(() => expect(document.querySelector('.n-bottom')).toBeNull())
    expect(onAllRemoved).not.toHaveBeenCalled()
    instance.destroy()
    await vi.waitFor(() => expect(onAllRemoved).toHaveBeenCalledTimes(1))
    expect(document.querySelector('.n-list')).toBeNull()
  })

  it('removes everything with the holder', async () => {
    const { instance, state } = mountVapor(Host, { show: true, config: { prefixCls: 'n', duration: false } })
    instance.open({ title: 'a' })
    await flush()
    state.config = { ...state.config, className: (placement: string) => `at-${placement}`, style: () => ({ color: 'red' }) }
    await flush()
    const list = document.querySelector<HTMLElement>('.n-list')!
    expect(list.classList.contains('at-topRight')).toBe(true)
    expect(list.style.color).toBe('red')
    state.show = false
    await flush()
    expect(notices()).toHaveLength(0)
    expect(() => instance.open({ title: 'b' })).not.toThrow()
  })

  it('takes text, DOM nodes, components and functions as content', async () => {
    const icon = document.createElement('i')
    const { host, state } = mountVapor(Notification, {
      prefixCls: 'n',
      duration: false,
      icon,
      title: () => createNode(Wrapper, () => ({ name: 'title' })),
      description: ['a', document.createElement('b')],
      actions: undefined,
      closable: { closeIcon: () => 'close' },
    })
    expect(host.querySelector('.n-notice-icon')!.firstElementChild).toBe(icon)
    expect(host.querySelector('.n-notice-title section')!.getAttribute('data-name')).toBe('title')
    expect(host.querySelector('.n-notice-description b')).toBeTruthy()
    expect(host.querySelector('button')!.textContent).toBe('close')

    Object.assign(state, { icon: undefined, title: 'T', description: undefined, actions: 'A' })
    await nextTick()
    expect(host.textContent).toBe('TAclose')
    expect(host.querySelector('.n-notice')!.firstElementChild!.className).toBe('n-notice-title')
  })

  it('keeps the components in a notice when others open or close', async () => {
    const onGone = vi.fn()
    const content = () => createNode(Counter, () => ({ label: 'c', onGone }))
    const { instance } = mountVapor(Host, { show: true, config: { prefixCls: 'n', duration: false } })
    instance.open({ key: 'a', title: content, description: content, icon: content, actions: content, closable: { closeIcon: content } })
    await flush()
    const counters = Array.from(document.querySelectorAll<HTMLElement>('.counter'))
    counters.forEach(el => el.click())
    instance.open({ key: 'b', title: 'b' })
    await flush()
    instance.close('b')
    await flush()
    expect(Array.from(document.querySelectorAll('.counter'))).toEqual(counters)
    expect(counters.map(el => el.textContent!.trim())).toEqual(Array.from({ length: 5 }, () => 'c1'))
    expect(onGone).not.toHaveBeenCalled()
    instance.close('a')
    await vi.waitFor(() => expect(onGone).toHaveBeenCalledTimes(5))
  })

  it('closes by the button, but not by a click on the notice', async () => {
    const calls: string[] = []
    const { host } = mountVapor(Notification, {
      prefixCls: 'n',
      duration: false,
      title: 'T',
      closable: { onClose: () => calls.push('closable') },
      onClose: () => calls.push('close'),
      onClick: () => calls.push('click'),
      props: { onClick: () => calls.push('root click') },
    })
    host.querySelector('button')!.click()
    expect(calls).toEqual(['closable', 'close'])
    host.querySelector<HTMLElement>('.n-notice-title')!.click()
    expect(calls.slice(2).sort()).toEqual(['click', 'root click'])
  })

  it('counts down, and stops while it is hovered', async () => {
    vi.useFakeTimers()
    try {
      const onClose = vi.fn()
      const { host, instance } = mountVapor(Notification, { prefixCls: 'n', title: 'T', duration: 1, showProgress: true, onClose })
      const root = host.querySelector('.n-notice')!
      expect(instance.nativeElement).toBe(root)
      await vi.advanceTimersByTimeAsync(500)
      const { value } = host.querySelector('progress')!
      expect(value).toBeGreaterThan(40)
      expect(value).toBeLessThan(60)
      root.dispatchEvent(new MouseEvent('mouseenter'))
      await vi.advanceTimersByTimeAsync(2000)
      expect(onClose).not.toHaveBeenCalled()
      root.dispatchEvent(new MouseEvent('mouseleave'))
      await vi.advanceTimersByTimeAsync(600)
      expect(onClose).toHaveBeenCalledTimes(1)
    }
    finally {
      vi.useRealTimers()
    }
  })

  it('measures the notices again when their content changes', async () => {
    mockSize()
    const item = (key: string, title: number) => ({ key, title, duration: false })
    const { state } = mountVapor(NotificationList, { prefixCls: 'n', placement: 'top', stack: false, configList: [item('a', 10), item('b', 20)] })
    const offsets = () => notices().map(el => `${el.textContent}:${el.style.getPropertyValue('--notification-y')}`)
    await flush()
    expect(offsets()).toEqual(['10:20px', '20:0px'])
    state.configList = [item('a', 10), item('b', 50)]
    await flush()
    expect(offsets()).toEqual(['10:50px', '50:0px'])

    state.stack = { threshold: 1, offset: 4 }
    await flush()
    expect(offsets()).toEqual(['10:44px', '50:0px'])
    document.querySelector('.n-list-content')!.dispatchEvent(new MouseEvent('mouseenter'))
    await flush()
    expect(offsets()).toEqual(['10:50px', '50:0px'])
    expect(document.querySelector('.n-stack-expanded')).toBeTruthy()
  })

  it('runs the motion with its hooks', async () => {
    const log: string[] = []
    const item = { key: 'a', title: 'a', duration: false }
    const { state } = mountVapor(NotificationList, {
      prefixCls: 'n',
      placement: 'top',
      configList: [item],
      motion: () => ({ name: 'fade', onBeforeEnter: () => log.push('before-enter'), onAfterLeave: () => log.push('after-leave') }),
      onAllRemoved: () => log.push('all-removed'),
    })
    expect(notices()[0]!.className).toContain('fade-enter-start')
    await vi.waitFor(() => expect(notices()[0]!.className).toBe('n-notice'))
    state.configList = []
    await nextTick()
    expect(notices()[0]!.className).toContain('fade-leave-start')
    await vi.waitFor(() => expect(log).toEqual(['before-enter', 'after-leave', 'all-removed']))
    expect(notices()).toHaveLength(0)
  })

  it('wraps the lists with renderNotifications', async () => {
    const renderNotifications = vi.fn((node: any, { key }: any) => createNode(Wrapper, () => ({ name: key }), { default: () => node }))
    const { instance, state } = mountVapor(Host, { show: true, config: { prefixCls: 'n', duration: false, renderNotifications } })
    instance.open({ title: 'a' })
    instance.open({ title: 'b', placement: 'top' })
    await flush()
    expect(Array.from(document.querySelectorAll('section'), el => [el.dataset.name, el.textContent])).toEqual([['topRight', 'a'], ['top', 'b']])
    // The list exists before its wrapper does, so only what is above the holder can provide for it
    expect(document.querySelector('.n-topRight')!.classList.contains('from-context')).toBe(true)

    const list = document.querySelector('.n-topRight')
    instance.open({ title: 'c' })
    state.config = { ...state.config, stack: true }
    await flush()
    expect(texts()).toEqual(['a', 'c', 'b'])
    expect(document.querySelector('.n-topRight')).toBe(list)
    expect(list!.classList.contains('n-stack')).toBe(true)
    expect(renderNotifications).toHaveBeenCalledTimes(2)
  })
})
