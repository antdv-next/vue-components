import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Slider from '../src'

const HANDLE_SELECTOR = '[role="slider"]'

// react-component/slider#1125
describe('slider with a null value', () => {
  it('allows an empty initial range and clearing a bound range', async () => {
    const empty = mount(Slider, { props: { range: true, defaultValue: null } })
    expect(empty.findAll(HANDLE_SELECTOR)).toHaveLength(0)
    empty.unmount()

    const wrapper = mount(Slider, { props: { range: true, value: [20, 60] as any } })
    expect(wrapper.findAll(HANDLE_SELECTOR)).toHaveLength(2)
    await wrapper.setProps({ value: null })
    expect(wrapper.findAll(HANDLE_SELECTOR)).toHaveLength(0)
    wrapper.unmount()
  })

  it('removes the active handle when a focused slider is cleared', async () => {
    const activeHandleRender = vi.fn(({ node }: any) => node)
    const wrapper = mount(Slider, { props: { value: 20 as any, activeHandleRender } })
    await wrapper.find(HANDLE_SELECTOR).trigger('focus')
    expect(activeHandleRender).toHaveBeenCalled()

    activeHandleRender.mockClear()
    await wrapper.setProps({ value: null })
    expect(wrapper.find('.vc-slider-handle').exists()).toBe(false)
    expect(activeHandleRender).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('does not complete with undefined while the bound value stays null', async () => {
    const onChange = vi.fn()
    const onChangeComplete = vi.fn()
    const onAfterChange = vi.fn()
    const wrapper = mount(
      () => (
        <Slider
          value={null}
          onChange={onChange}
          onChangeComplete={onChangeComplete}
          onAfterChange={onAfterChange}
        />
      ),
      { attachTo: document.body },
    )
    vi.spyOn(wrapper.element, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 100, height: 10 } as DOMRect)
    wrapper.element.dispatchEvent(new MouseEvent('mousedown', { clientX: 20, bubbles: true, cancelable: true }))
    await nextTick()
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }))
    await nextTick()

    expect(onChange).toHaveBeenCalledWith(20)
    expect(onChangeComplete).not.toHaveBeenCalled()
    expect(onAfterChange).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
