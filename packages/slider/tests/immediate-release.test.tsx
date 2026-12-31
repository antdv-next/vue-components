import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Slider from '../src'

function fire(target: EventTarget, type: string, x = 0) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x })
  Object.defineProperties(event, { pageX: { value: x }, pageY: { value: 0 } })
  target.dispatchEvent(event)
}

function mountSlider(props: Record<string, any>) {
  const onChangeComplete = vi.fn()
  const wrapper = mount(() => <Slider {...props} onChangeComplete={onChangeComplete} />, { attachTo: document.body })
  // The slider root and its rail are both measured
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockReturnValue({ left: 0, top: 0, right: 100, bottom: 10, width: 100, height: 10 } as DOMRect)
  return { wrapper, onChangeComplete }
}

// react-component/slider#1127
describe('slider released before the next render', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('completes with the last move', async () => {
    const { wrapper, onChangeComplete } = mountSlider({ defaultValue: 20 })
    const handle = wrapper.find('[role="slider"]')
    fire(handle.element, 'mousedown', 20)
    fire(document, 'mousemove', 60)
    fire(document, 'mouseup', 60)
    expect(onChangeComplete.mock.calls).toEqual([[60]])

    await nextTick()
    expect(handle.attributes('aria-valuenow')).toBe('60')
    wrapper.unmount()
  })

  it('completes the first rail click of an initially empty slider', async () => {
    const { wrapper, onChangeComplete } = mountSlider({ defaultValue: null })
    fire(wrapper.find('.vc-slider-rail').element, 'mousedown', 60)
    fire(document, 'mouseup', 60)
    expect(onChangeComplete.mock.calls).toEqual([[60]])

    await nextTick()
    expect(wrapper.find('[role="slider"]').attributes('aria-valuenow')).toBe('60')
    wrapper.unmount()
  })

  it('keeps a fixed controlled value', () => {
    const { wrapper, onChangeComplete } = mountSlider({ value: 20 })
    fire(wrapper.find('[role="slider"]').element, 'mousedown', 20)
    fire(document, 'mousemove', 60)
    fire(document, 'mouseup', 60)
    expect(onChangeComplete.mock.calls).toEqual([[20]])
    wrapper.unmount()
  })

  it('truncates an insertion to the fixed handle count', () => {
    const { wrapper, onChangeComplete } = mountSlider({ range: { editable: true }, count: 1, defaultValue: [20, 60] })
    fire(wrapper.find('.vc-slider-rail').element, 'mousedown', 80)
    fire(document, 'mouseup', 80)
    expect(onChangeComplete.mock.calls).toEqual([[[20, 60]]])
    wrapper.unmount()
  })
})
