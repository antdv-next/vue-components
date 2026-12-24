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

// react-component/slider#1116
describe('slider steps out of range', () => {
  it.each([
    ['max', undefined, '1'],
    ['a zero mark', { 0: 'Neutral' }, '0'],
  ])('ignores them when aligning with %s', (_, marks, expected) => {
    const wrapper = mount(Slider, { props: { min: -10, max: 1, step: 6, value: 0, marks } as any })
    expect(wrapper.get('[role="slider"]').attributes('aria-valuenow')).toBe(expected)
  })
})
