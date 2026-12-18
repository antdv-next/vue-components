// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Slider from '../src'
import { getOffset } from '../src/util'

describe('slider offset', () => {
  it('returns 0 when min equals max', () => {
    expect(getOffset(5, 10, 10)).toBe(0)
    expect(getOffset(10, 10, 10)).toBe(0)
  })

  it('resets the handle and track when min reaches max', async () => {
    const wrapper = mount(Slider, { props: { min: 0, max: 10, value: 5 } })
    const handle = () => wrapper.get('.vc-slider-handle').element as HTMLElement
    const track = () => wrapper.get('.vc-slider-track').element as HTMLElement

    expect(handle().style.left).toBe('50%')
    expect(track().style.width).toBe('50%')

    await wrapper.setProps({ min: 10, max: 10 })
    expect(handle().style.left).toBe('0%')
    expect(track().style.left).toBe('0%')
    expect(track().style.width).toBe('0%')

    await wrapper.setProps({ min: 0, max: 10 })
    expect(handle().style.left).toBe('50%')
    expect(track().style.width).toBe('50%')
  })
})
