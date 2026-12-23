import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Dots from '../src/Dots.vue'

// Vapor cannot put dots into vnodes, see `items.test.tsx`
const isVapor = !!(Dots as any).__vapor

const base = { dotsClass: 'dots', slideCount: 2, slidesToShow: 1, slidesToScroll: 1, currentSlide: 0 }

describe.skipIf(isVapor)('slick dots', () => {
  it('renders with the new customPaging and appendDots', async () => {
    const wrapper = mount(Dots as any, {
      props: {
        ...base,
        customPaging: (i: number) => <a>{`old-${i}`}</a>,
        appendDots: (dots: any) => <ul>{dots}</ul>,
      },
    })
    expect(wrapper.findAll('a').map(a => a.text())).toEqual(['old-0', 'old-1'])

    await wrapper.setProps({
      customPaging: (i: number) => <b>{`new-${i}`}</b>,
      appendDots: (dots: any) => <ol>{dots}</ol>,
    })
    expect(wrapper.findAll('ol b').map(b => b.text())).toEqual(['new-0', 'new-1'])

    await wrapper.setProps({ customPaging: undefined })
    expect(wrapper.findAll('button').map(b => b.text())).toEqual(['1', '2'])
  })
})
