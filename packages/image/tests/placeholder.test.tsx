import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import Image from '../src'
import { isImageValid } from '../src/util'

// We need to control the image loading state
vi.mock('../src/util', () => ({
  isImageValid: vi.fn(),
}))

describe('placeholder', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    delete (HTMLImageElement.prototype as any).decode
  })

  it('should show placeholder while image is loading', async () => {
    // Mock image loading in progress (not resolved yet)
    const imageValidPromise = new Promise<boolean>(() => {
      // This promise intentionally never resolves to simulate loading
    });
    (isImageValid as any).mockReturnValue(imageValidPromise)

    const wrapper = mount(Image, {
      props: {
        src: 'https://example.com/image.png',
        placeholder: true,
      },
    })

    await wrapper.vm.$nextTick()

    // Verify placeholder is shown during loading
    expect(wrapper.find('.vc-image-img-placeholder').exists()).toBe(true)
  })

  // jsdom has no `decode`
  function mockImage(complete: boolean, decode: () => Promise<void>, naturalWidth = 0) {
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(complete)
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(naturalWidth)
    HTMLImageElement.prototype.decode = decode
  }

  // Some Firefox versions report no natural size for an SVG without width and height
  it.each([
    ['hides', 'is shown', { complete: true, valid: true, decoded: true }],
    ['keeps', 'failed itself', { complete: true, valid: true, decoded: false }],
    ['keeps', 'is still loading', { complete: false, valid: true, decoded: true }],
    ['keeps', 'is not checked yet', { complete: true, valid: undefined, decoded: true }],
  ])('%s the placeholder when the load event is missed and the image %s', async (result, _, { complete, valid, decoded }) => {
    mockImage(complete, () => decoded ? Promise.resolve() : Promise.reject(new Error('broken')))
    ;(isImageValid as any).mockReturnValue(valid ? Promise.resolve(true) : new Promise(() => {}))

    const on = ref(false)
    const wrapper = mount(() => (
      <Image src="https://example.com/image.svg" placeholder={on.value ? <i>wait</i> : undefined} />
    ))
    await flushPromises()
    on.value = true
    await nextTick()

    expect(wrapper.find('.vc-image-placeholder').exists()).toBe(result === 'keeps')
  })

  it('does not decode an image whose size is known', async () => {
    const decode = vi.fn(() => Promise.resolve())
    ;(isImageValid as any).mockReturnValue(Promise.resolve(true))
    const wrapper = mount(() => <Image src="https://example.com/image.png" placeholder={<i>wait</i>} />)
    // Complete only now, so the ref does not see it at render
    mockImage(true, decode, 100)
    await flushPromises()

    expect(wrapper.find('.vc-image-placeholder').exists()).toBe(false)
    expect(decode).not.toHaveBeenCalled()
  })

  it.each(['check', 'decode'])('does not use the %s of the previous src', async (step) => {
    let finish!: (valid?: any) => void
    const pending = new Promise<any>((resolve) => {
      finish = resolve
    })
    mockImage(true, () => step === 'decode' ? pending : Promise.resolve())
    ;(isImageValid as any)
      .mockReturnValueOnce(step === 'check' ? pending : Promise.resolve(true))
      .mockReturnValue(new Promise(() => {}))

    const src = ref('https://example.com/a.svg')
    const wrapper = mount(() => <Image src={src.value} placeholder={<i>wait</i>} />)
    await flushPromises()
    src.value = 'https://example.com/b.svg'
    await nextTick()
    finish(true)
    await flushPromises()

    expect(wrapper.find('.vc-image-placeholder').exists()).toBe(true)
  })
})
