import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import Slider from '../src'

// Vapor needs `items`, see `items.test.tsx`
const isVapor = !!(Slider as any).__vapor

describe.skipIf(isVapor)('slick image click', () => {
  it('focuses the parent of an image once, however often the slider was updated', async () => {
    const tick = ref(0)
    const wrapper = mount(() => (
      <Slider infinite nextArrow={<button>{tick.value}</button>}>
        <div key="1"><a tabindex={0}><img src="/1.png" /></a></div>
        <div key="2">2</div>
      </Slider>
    ))
    const update = async (times: number) => {
      for (let i = 0; i < times; i += 1) {
        tick.value += 1
        await nextTick()
      }
    }
    await update(10)

    const image = wrapper.find('.slick-current img').element as HTMLImageElement
    const focus = vi.spyOn(image.parentElement!, 'focus')
    image.click()
    expect(focus).toHaveBeenCalledTimes(1)

    // A handler set by the user is called as well, and keeps the focus call
    const onclick = vi.fn()
    image.onclick = onclick
    await update(10)
    image.click()
    expect(onclick).toHaveBeenCalledTimes(1)
    expect(focus).toHaveBeenCalledTimes(2)
  })
})
