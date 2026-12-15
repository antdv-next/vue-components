import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Image from '../src'

let probes: ((valid: boolean) => Promise<void>)[] = []

// The probe and the image load the same src on their own, either can tell the failure first
vi.mock('../src/util', () => ({
  isImageValid: () => new Promise<boolean>((resolve) => {
    probes.push(async (valid) => {
      resolve(valid)
      await nextTick()
      await nextTick()
    })
  }),
}))

const fallback = '/fallback.png'

describe('error event', () => {
  let complete = false

  beforeEach(() => {
    probes = []
    complete = false
    vi.useFakeTimers()
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockImplementation(() => complete)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  function setup(props: Record<string, any> = {}) {
    // Where the event came from, with the src the image had by then
    const events: [src: string | null, native: boolean][] = []
    const native = new WeakSet<Event>()
    const onError = vi.fn((e: Event) => {
      events.push([(e.target as HTMLImageElement).getAttribute('src'), native.has(e)])
    })
    const wrapper = mount(Image, {
      props: { src: '/bad.png', preview: false, onError, ...props },
    })
    const img = wrapper.find('img')
    const fail = async () => {
      const event = new Event('error')
      native.add(event)
      img.element.dispatchEvent(event)
      await nextTick()
    }
    return { wrapper, onError, events, img, fail }
  }

  describe('image failed as well, its event is still queued', () => {
    // Not complete yet when it is mounted
    function setupFailed(props?: Record<string, any>) {
      const result = setup(props)
      complete = true
      return result
    }

    it('shows the fallback after the event', async () => {
      const { wrapper, events, img, fail } = setupFailed({ fallback })
      await probes[0](false)
      expect(img.attributes('src')).toBe('/bad.png')

      await fail()
      expect(img.attributes('src')).toBe(fallback)
      expect(wrapper.find('.vc-image-error').exists()).toBe(true)

      vi.runAllTimers()
      expect(events).toEqual([['/bad.png', true]])
      wrapper.unmount()
    })

    it('fires the event when it does not come', async () => {
      const { wrapper, events, img } = setupFailed({ fallback })
      await probes[0](false)
      vi.runAllTimers()
      await nextTick()

      expect(img.attributes('src')).toBe(fallback)
      expect(events).toEqual([['/bad.png', false]])
      wrapper.unmount()
    })

    it('fires nothing when the image is loaded after all', async () => {
      const { wrapper, onError, img } = setupFailed({ fallback })
      await probes[0](false)
      await img.trigger('load')
      vi.runAllTimers()
      await nextTick()

      expect(onError).not.toHaveBeenCalled()
      expect(img.attributes('src')).toBe('/bad.png')
      wrapper.unmount()
    })

    it.each([
      ['the src changes', (wrapper: any) => wrapper.setProps({ src: '/good.png' })],
      ['it is unmounted', (wrapper: any) => wrapper.unmount()],
    ])('stops waiting when %s', async (_, change) => {
      const { wrapper, onError } = setupFailed({ fallback })
      await probes[0](false)
      await change(wrapper)
      vi.runAllTimers()
      expect(onError).not.toHaveBeenCalled()
    })

    it('keeps the src changed by the handler', async () => {
      const onError = vi.fn()
      const { wrapper, img, fail } = setupFailed({ fallback, onError })
      onError.mockImplementation(() => wrapper.setProps({ src: '/good.png' }))
      await probes[0](false)
      await fail()
      await probes[1](true)
      vi.runAllTimers()
      await nextTick()

      expect(img.attributes('src')).toBe('/good.png')
      expect(onError).toHaveBeenCalledTimes(1)
      wrapper.unmount()
    })
  })

  describe('image is still loading', () => {
    it('shows the fallback at once and fires the event', async () => {
      const { wrapper, events, img } = setup({ fallback })
      await probes[0](false)
      expect(img.attributes('src')).toBe(fallback)
      expect(events).toEqual([['/bad.png', false]])
      wrapper.unmount()
    })

    it('fires for every failed src', async () => {
      const { wrapper, events } = setup({ fallback })
      await probes[0](false)
      await wrapper.setProps({ src: '/bad2.png' })
      await probes[1](false)
      await wrapper.setProps({ src: '/bad.png' })
      await probes[2](false)
      expect(events.map(([src]) => src)).toEqual(['/bad.png', '/bad2.png', '/bad.png'])
      wrapper.unmount()
    })

    it('fires once when the handler removes the fallback', async () => {
      const onError = vi.fn()
      const { wrapper, img, fail } = setup({ fallback, onError })
      onError.mockImplementation(() => wrapper.setProps({ fallback: undefined }))
      await probes[0](false)
      expect(img.attributes('src')).toBe('/bad.png')

      await fail()
      expect(onError).toHaveBeenCalledTimes(1)
      wrapper.unmount()
    })

    it('still reports a failed fallback', async () => {
      const { wrapper, events, fail } = setup({ fallback })
      await probes[0](false)
      await fail()
      expect(events).toEqual([['/bad.png', false], [fallback, true]])
      wrapper.unmount()
    })
  })

  it('fires once when the image fails before the probe', async () => {
    complete = true
    const { wrapper, events, img, fail } = setup({ fallback })
    await fail()
    await probes[0](false)
    vi.runAllTimers()

    expect(img.attributes('src')).toBe(fallback)
    expect(events).toEqual([['/bad.png', true]])
    wrapper.unmount()
  })

  it('does not wait when the image failed before it was mounted', async () => {
    // e.g. rendered by the server
    complete = true
    const { wrapper, events, img } = setup({ fallback })
    await probes[0](false)
    expect(img.attributes('src')).toBe(fallback)
    expect(events).toEqual([['/bad.png', false]])
    wrapper.unmount()
  })

  it.each([
    // The image is not replaced, so the browser fires the event itself
    ['without fallback', {}],
    ['when the fallback is the same image', { fallback: '/bad.png' }],
    // Nothing failed to load
    ['without src', { fallback, src: undefined }],
    // Unknown, the image may load another one
    ['with srcset', { fallback, srcset: '/good.png 2x' }],
  ])('leaves the event to the browser %s', async (_, props) => {
    const { wrapper, onError } = setup(props)
    await probes[0](false)
    vi.runAllTimers()
    expect(wrapper.find('.vc-image-error').exists()).toBe(true)
    expect(onError).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('does not fire for an image that is loaded', async () => {
    const { wrapper, onError, img } = setup({ fallback })
    await img.trigger('load')
    await probes[0](false)
    vi.runAllTimers()
    expect(onError).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
