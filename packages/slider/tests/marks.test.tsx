// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Slider from '../src'

describe('slider marks semantic', () => {
  // react-component/slider#1106
  it('supports classNames and styles for marks container and mark labels', () => {
    const wrapper = mount(Slider, {
      props: {
        min: 0,
        max: 100,
        marks: {
          0: '0',
          50: { label: '50', style: { color: 'red', left: '10%' } },
          100: '100',
        },
        classNames: { marks: 'custom-marks', mark: 'custom-mark' },
        styles: {
          marks: { backgroundColor: 'yellow' },
          mark: { color: 'blue', fontSize: '14px', left: '99%' },
        },
      },
    })

    const marksEl = wrapper.find('.vc-slider-mark')
    expect(marksEl.classes()).toContain('custom-marks')
    expect((marksEl.element as HTMLElement).style.backgroundColor).toBe('yellow')

    const texts = wrapper.findAll('.vc-slider-mark-text')
    expect(texts).toHaveLength(3)
    texts.forEach((t) => {
      expect(t.classes()).toContain('custom-mark')
      expect((t.element as HTMLElement).style.fontSize).toBe('14px')
    })

    // semantic style < calculated position < per-mark style
    const first = texts[0].element as HTMLElement
    expect(first.style.color).toBe('blue')
    expect(first.style.left).toBe('0%')
    const middle = texts[1].element as HTMLElement
    expect(middle.style.color).toBe('red')
    expect(middle.style.left).toBe('10%')
    expect((texts[2].element as HTMLElement).style.left).toBe('100%')
  })
})
