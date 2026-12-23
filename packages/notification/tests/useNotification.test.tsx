import type { NotificationAPI, NotificationConfig } from '../src'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, shallowRef } from 'vue'
import { Notification, useNotification } from '../src'

describe('useNotification', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  const isVapor = (Notification as any).__vapor
  const texts = (root: ParentNode = document) => Array.from(root.querySelectorAll('.vc-notification-notice'), el => el.textContent)
  const flush = async () => {
    await nextTick()
    await nextTick()
  }

  function setup(config: any = {}) {
    let api!: NotificationAPI
    const wrapper = mount(defineComponent(() => {
      const [value, Holder] = useNotification(config)
      api = value
      return () => <main><Holder /></main>
    }), { attachTo: document.body, global: { stubs: { 'transition-group': false } } })
    return { api, wrapper }
  }

  it('opens, updates, closes and destroys', async () => {
    const onAllRemoved = vi.fn()
    const { api, wrapper } = setup({ duration: false, onAllRemoved } satisfies NotificationConfig)
    api.open({ title: 'a' })
    api.open({ key: 'b', title: 'b' })
    await flush()
    expect(texts()).toEqual(['a', 'b'])
    expect(document.querySelector('.vc-notification')!.parentElement).toBe(document.body)

    api.open({ key: 'b', title: 'c' })
    await flush()
    expect(texts()).toEqual(['a', 'c'])

    api.close('b')
    await vi.waitFor(() => expect(texts()).toEqual(['a']))
    expect(onAllRemoved).not.toHaveBeenCalled()

    api.destroy()
    await vi.waitFor(() => expect(onAllRemoved).toHaveBeenCalledTimes(1))
    expect(document.querySelector('.vc-notification')).toBeNull()

    api.open({ title: 'd' })
    await flush()
    expect(texts()).toEqual(['d'])
    wrapper.unmount()
    expect(document.querySelector('.vc-notification')).toBeNull()
  })

  it('shares its config with the notices, which can override it', async () => {
    const config = shallowRef<NotificationConfig>({ prefixCls: 'x', duration: false, closable: true, placement: 'bottom', maxCount: 2, className: placement => `in-${placement}`, style: placement => ({ content: `"${placement}"` }) })
    const { api } = setup(config)
    api.open({ title: 'a' })
    api.open({ title: 'b', closable: undefined })
    api.open({ title: 'c', closable: false })
    api.open({ title: 'd', placement: 'top' })
    await flush()
    const list = (placement: string) => document.querySelector(`.x-list.x-${placement}`)!
    expect(Array.from(list('bottom').querySelectorAll('.x-notice'), el => [el.querySelector('.x-notice-title')!.textContent, !!el.querySelector('button')])).toEqual([['c', false]])
    expect(list('top').querySelector('.x-notice-title')!.textContent).toBe('d')
    expect(list('top').classList.contains('in-top')).toBe(true)

    config.value = { ...config.value, className: () => 'later' }
    await flush()
    expect(list('top').className).toContain('later')
  })

  it('renders into the given container and follows it', async () => {
    const [first, second] = [0, 1].map(() => document.body.appendChild(document.createElement('div')))
    const config = shallowRef<NotificationConfig>({ duration: false, getContainer: () => first! })
    const { api } = setup(config)
    api.open({ title: 'a' })
    await flush()
    expect(texts(first)).toEqual(['a'])
    config.value = { duration: false, getContainer: () => second! }
    await flush()
    expect(texts(first)).toEqual([])
    expect(texts(second)).toEqual(['a'])
  })

  it('wraps the lists with renderNotifications', async () => {
    const Wrapper = defineComponent({ props: ['name'], setup: (props, { slots }) => () => <section data-name={props.name}>{slots.default?.()}</section> })
    const renderNotifications = vi.fn((node: any, { prefixCls, key }: any) => <Wrapper name={`${prefixCls}-${key}`} key={key}>{node}</Wrapper>)
    // A Vapor list cannot be the child of a vnode
    const { api } = setup({ duration: false, renderNotifications: isVapor ? vi.fn(node => node) : renderNotifications })
    api.open({ title: 'a' })
    api.open({ title: 'b', placement: 'top' })
    await flush()
    expect(texts()).toEqual(['a', 'b'])
    if (!isVapor) {
      expect(Array.from(document.querySelectorAll('section'), el => [el.dataset.name, texts(el)])).toEqual([
        ['vc-notification-topRight', ['a']],
        ['vc-notification-top', ['b']],
      ])
    }
    const el = document.querySelector('.vc-notification-list')
    api.open({ title: 'c' })
    await flush()
    expect(texts()).toEqual(['a', 'c', 'b'])
    expect(document.querySelector('.vc-notification-list')).toBe(el)
  })

  // A Vapor holder is a component, a vnode render function has no use for what it returns
  it.skipIf(isVapor)('returns the holder as a function too', async () => {
    let api!: NotificationAPI
    mount(defineComponent(() => {
      const [value, holder] = useNotification({ duration: false })
      api = value
      return () => holder() as any
    }), { attachTo: document.body, global: { stubs: { 'transition-group': false } } })
    api.open({ title: 'a' })
    await flush()
    expect(texts()).toEqual(['a'])
  })

  it('closes a notice when its time is up', async () => {
    const onClose = vi.fn()
    const { api } = setup({ duration: 0.05 })
    api.open({ title: 'a', onClose })
    await flush()
    expect(texts()).toEqual(['a'])
    await vi.waitFor(() => expect(texts()).toEqual([]))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
