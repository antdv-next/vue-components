import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, onUpdated, ref } from 'vue'
import Slider from '../src'

// Vapor needs `items`, see `items.test.tsx`
const isVapor = !!(Slider as any).__vapor

const onCardUpdated = vi.fn()

const Card = defineComponent((_, { slots }) => {
  onUpdated(onCardUpdated)
  return () => <section>{slots.default?.()}</section>
})

describe.skipIf(isVapor)('slick content updates', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    onCardUpdated.mockClear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  async function settle() {
    await vi.advanceTimersByTimeAsync(1000)
    await nextTick()
  }

  const current = (wrapper: any) => wrapper.find('.slick-current').attributes('data-index')

  it('does not update the content of the slides when the slide changes', async () => {
    const wrapper = mount(() => (
      <Slider infinite>
        {[1, 2, 3, 4, 5].map(i => <div key={i}><Card>{i}</Card></div>)}
      </Slider>
    ))
    await settle()
    onCardUpdated.mockClear()

    for (const index of ['1', '2']) {
      await wrapper.find('.slick-next').trigger('click')
      await settle()
      expect(current(wrapper)).toBe(index)
    }
    expect(wrapper.findAll('section').map(card => card.text())).toEqual(['5', '1', '2', '3', '4', '5', '1'])
    expect(onCardUpdated).not.toHaveBeenCalled()
  })

  it('does not update the content of slides with several rows', async () => {
    const wrapper = mount(() => (
      <Slider infinite rows={2}>
        {[1, 2, 3, 4, 5, 6].map(i => <div key={i}><Card>{i}</Card></div>)}
      </Slider>
    ))
    await settle()
    onCardUpdated.mockClear()
    await wrapper.find('.slick-next').trigger('click')
    await settle()
    expect(current(wrapper)).toBe('1')
    expect(wrapper.findAll('section')).toHaveLength(10)
    expect(onCardUpdated).not.toHaveBeenCalled()
  })

  it('does not update the content of the slides while dragging', async () => {
    const wrapper = mount(() => (
      <Slider infinite>
        {[1, 2, 3].map(i => <div key={i}><Card>{i}</Card></div>)}
      </Slider>
    ))
    await settle()
    onCardUpdated.mockClear()

    const list = wrapper.find('.slick-list')
    const track = wrapper.find<HTMLElement>('.slick-track').element
    await list.trigger('mousedown', { clientX: 200, clientY: 0 })
    const styles = new Set<string>()
    for (let i = 1; i <= 5; i += 1) {
      await list.trigger('mousemove', { clientX: 200 - i * 10, clientY: 0 })
      styles.add(track.getAttribute('style')!)
    }
    expect(styles.size).toBe(5)
    expect(onCardUpdated).not.toHaveBeenCalled()
  })

  it('updates slides and their clones that read outer state when a method is called', async () => {
    const slider = ref()
    let text = 'a'
    const wrapper = mount(() => (
      <Slider ref={slider} infinite>
        {[1, 2, 3].map(i => <div key={i}><Card>{{ default: () => `${text}${i}` }}</Card></div>)}
      </Slider>
    ))
    const texts = () => wrapper.findAll('section').map(card => card.text())
    await settle()

    text = 'b'
    slider.value.slickGoTo(2)
    await settle()
    expect(texts()).toEqual(['b3', 'b1', 'b2', 'b3', 'b1'])

    text = 'c'
    slider.value.slickPrev()
    await settle()
    expect(texts()).toEqual(['c3', 'c1', 'c2', 'c3', 'c1'])

    text = 'd'
    slider.value.slickPlay()
    await nextTick()
    expect(texts()).toEqual(['d3', 'd1', 'd2', 'd3', 'd1'])
    text = 'e'
    slider.value.slickPause()
    await nextTick()
    expect(texts()).toEqual(['e3', 'e1', 'e2', 'e3', 'e1'])
  })

  it('updates slides and their clones that read outer state when the parent renders', async () => {
    const slider = ref()
    const tick = ref(0)
    let text = 'a'
    const wrapper = mount(() => (
      <Slider ref={slider} infinite class={`tick-${tick.value}`}>
        {[1, 2, 3].map(i => <div key={i}><Card>{{ default: () => `${text}${i}` }}</Card></div>)}
      </Slider>
    ))
    await settle()
    slider.value.slickNext()
    await settle()

    text = 'b'
    tick.value += 1
    await nextTick()
    expect(wrapper.findAll('section').map(card => card.text())).toEqual(['b3', 'b1', 'b2', 'b3', 'b1'])
  })

  it('loads lazy slides and their clones once they are reached', async () => {
    const slider = ref()
    const wrapper = mount(() => (
      <Slider ref={slider} infinite lazyLoad="ondemand">
        {[1, 2, 3].map(i => <div key={i}><Card>{i}</Card></div>)}
      </Slider>
    ))
    const texts = () => wrapper.findAll('.slick-slide').map(slide => slide.text())
    await settle()
    expect(texts()).toEqual(['', '1', '', '', '1'])

    slider.value.slickNext()
    await settle()
    expect(texts()).toEqual(['', '1', '2', '', '1'])

    slider.value.slickNext()
    await settle()
    slider.value.slickNext()
    await settle()
    expect(texts()).toEqual(['3', '1', '2', '3', '1'])
  })
})
