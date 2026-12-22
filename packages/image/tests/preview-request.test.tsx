import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'
import Image from '../src'

let requests: { src: string, resolve: (valid: boolean) => void }[] = []

vi.mock('../src/util', async importOriginal => ({
  ...await importOriginal<typeof import('../src/util')>(),
  isImageValid: (src: string) => new Promise<boolean>((resolve) => {
    requests.push({ src, resolve })
  }),
}))

async function flush() {
  await vi.runAllTimersAsync()
  await nextTick()
}

const requested = (src: string) => requests.filter(item => item.src === src).length
const previewImg = () => document.body.querySelector('.vc-image-preview-img')

describe('requests of the preview image', () => {
  beforeEach(() => {
    requests = []
    vi.useFakeTimers()
  })

  afterEach(() => {
    document.body.innerHTML = ''
    vi.useRealTimers()
  })

  async function settle(valid: (src: string) => boolean) {
    requests.forEach(({ src, resolve }) => resolve(valid(src)))
    await flush()
  }

  it('does not request the originals until a preview is opened', async () => {
    const state = reactive({ version: 1, render: 0 })
    const wrapper = mount(() => [0, 1, 2].map(i => (
      <Image
        key={i}
        src={`/thumb${i}.png`}
        data-render={state.render}
        preview={{ src: `/original${i}.png?${state.version}`, getContainer: false } as any}
      />
    )), { attachTo: document.body })
    await flush()
    state.render += 1
    state.version = 2
    await flush()
    expect(requests.filter(({ src }) => src.startsWith('/original'))).toEqual([])

    await wrapper.findAll('.vc-image')[1].trigger('click')
    await flush()
    expect(previewImg()?.getAttribute('src')).toBe('/original1.png?2')
    expect(requests.filter(({ src }) => src.startsWith('/original')).map(({ src }) => src)).toEqual(['/original1.png?2'])

    // Neither does one that was closed again
    ;(document.body.querySelector('.vc-image-preview-close') as HTMLElement).click()
    await flush()
    state.version = 3
    await flush()
    expect(requested('/original1.png?3')).toBe(0)
    wrapper.unmount()
  })

  it('does not request the images of a closed group', async () => {
    const wrapper = mount(() => (
      <Image.PreviewGroup items={['/a.png', '/b.png']} preview={{ getContainer: false } as any}>
        <Image src="/b.png" preview={{ src: '/b.png' }} />
      </Image.PreviewGroup>
    ), { attachTo: document.body })
    await flush()
    expect(requested('/a.png')).toBe(0)

    await wrapper.find('.vc-image').trigger('click')
    await flush()
    expect(previewImg()?.getAttribute('src')).toBe('/b.png')
    expect(requested('/a.png')).toBe(0)
    wrapper.unmount()
  })

  it('shows the fallback in the preview when only the original fails, and keeps it when reopened', async () => {
    const state = reactive({ open: true, src: '/original.png' })
    const wrapper = mount(() => (
      <Image
        src="/thumb.png"
        fallback="/fallback.png"
        preview={{ src: state.src, open: state.open, getContainer: false } as any}
      />
    ), { attachTo: document.body })
    await flush()
    expect(previewImg()?.getAttribute('src')).toBe('/original.png')
    await settle(src => src === '/thumb.png')
    expect(previewImg()?.getAttribute('src')).toBe('/fallback.png')

    state.open = false
    await flush()
    expect(previewImg()).toBeNull()
    state.open = true
    await nextTick()
    await nextTick()
    expect(previewImg()?.getAttribute('src')).toBe('/fallback.png')

    state.src = '/original2.png'
    await flush()
    expect(previewImg()?.getAttribute('src')).toBe('/original2.png')
    await settle(() => true)
    expect(previewImg()?.getAttribute('src')).toBe('/original2.png')
    wrapper.unmount()
  })

  it('opens with the fallback when the image itself failed before', async () => {
    const state = reactive({ src: '/bad.png' })
    const wrapper = mount(() => (
      <Image src={state.src} fallback="/fallback.png" preview={{ getContainer: false } as any} />
    ), { attachTo: document.body })
    await settle(() => false)
    expect(wrapper.find('img').attributes('src')).toBe('/fallback.png')

    await wrapper.find('.vc-image').trigger('click')
    await nextTick()
    expect(previewImg()?.getAttribute('src')).toBe('/fallback.png')

    state.src = '/good.png'
    await flush()
    expect(previewImg()?.getAttribute('src')).toBe('/good.png')
    await settle(src => src !== '/bad.png')
    expect(previewImg()?.getAttribute('src')).toBe('/good.png')
    wrapper.unmount()
  })

  it.each([
    ['its images', undefined],
    ['items', ['/bad.png', '/good.png']],
  ])('opens a group of %s with the fallback when the image itself failed before', async (_, items) => {
    const wrapper = mount(() => (
      <Image.PreviewGroup items={items} fallback="/fallback.png" preview={{ getContainer: false } as any}>
        <Image src="/bad.png" />
        <Image src="/good.png" />
      </Image.PreviewGroup>
    ), { attachTo: document.body })
    await settle(src => src === '/good.png')

    await wrapper.find('.vc-image').trigger('click')
    await nextTick()
    expect(previewImg()?.getAttribute('src')).toBe('/fallback.png')

    ;(document.body.querySelector('.vc-image-preview-switch-next') as HTMLElement).click()
    await flush()
    expect(previewImg()?.getAttribute('src')).toBe('/good.png')
    wrapper.unmount()
  })

  it('shows an image of a group that failed before and is available again', async () => {
    const wrapper = mount(() => (
      <Image.PreviewGroup fallback="/fallback.png" preview={{ getContainer: false } as any}>
        <Image src="/1.png" />
        <Image src="/2.png" />
      </Image.PreviewGroup>
    ), { attachTo: document.body })
    await settle(() => false)

    await wrapper.find('.vc-image').trigger('click')
    ;(document.body.querySelector('.vc-image-preview-switch-next') as HTMLElement).click()
    await nextTick()
    expect(previewImg()?.getAttribute('src')).toBe('/fallback.png')
    await settle(() => true)
    expect(previewImg()?.getAttribute('src')).toBe('/2.png')
    wrapper.unmount()
  })
})
