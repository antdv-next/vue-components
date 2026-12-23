import createNode from '@v-c/util/dist/createNode'
import { resetWarned } from '@v-c/util/dist/warning'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Slider from '../../src'
import Counter from '../Counter.vue'

function text(item: any) {
  return Object.assign(document.createElement('p'), { textContent: item })
}

describe('slick in a plain Vapor app', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  const settle = async () => {
    await vi.advanceTimersByTimeAsync(1000)
    await nextTick()
  }

  it('renders and moves slides, and unmounts what is in them', async () => {
    const onGone = vi.fn()
    const { host, state, instance } = mountVapor(Slider, { 'items': ['a', 'b', 'c'], 'dots': true, 'class': 'own', 'data-x': 1 }, {
      default: (props: any) => createNode(Counter, () => ({ label: props.item, onGone })),
    })
    const root = host.firstElementChild!
    const texts = () => Array.from(host.querySelectorAll('.slick-slide'), slide => slide.textContent!.trim())
    await settle()
    expect([root.className, root.getAttribute('data-x')]).toEqual(['slick-slider slick-initialized own', '1'])
    expect(texts()).toEqual(['c', 'a', 'b', 'c', 'a'])
    instance.slickNext()
    await settle()
    expect(host.querySelector('.slick-current')!.textContent!.trim()).toBe('b')
    host.querySelectorAll<HTMLElement>('.slick-dots button')[2]!.click()
    await settle()
    expect(host.querySelector('.slick-current')!.textContent!.trim()).toBe('c')
    expect(onGone).not.toHaveBeenCalled()

    state.infinite = false
    await settle()
    expect(texts()).toEqual(['a', 'b', 'c'])
    expect(onGone).toHaveBeenCalledTimes(2)
  })

  it('takes a DOM node as an arrow, and a function that makes one', async () => {
    const node = document.createElement('i')
    const { host, state } = mountVapor(Slider, { items: ['a', 'b', 'c'], nextArrow: node, prevArrow: () => document.createElement('b') }, {
      default: (props: any) => text(props.item),
    })
    await settle()
    expect(host.querySelector('i.slick-arrow.slick-next')).toBe(node)
    node.click()
    await settle()
    expect(host.querySelector('.slick-current')!.textContent).toBe('b')
    expect(node.getAttribute('currentslide')).toBe('1')
    host.querySelector<HTMLElement>('b.slick-prev')!.click()
    await settle()
    expect(host.querySelector('.slick-current')!.textContent).toBe('a')

    // Without arrows for a while
    state.slidesToShow = 3
    await settle()
    expect(host.querySelector('.slick-arrow')).toBeNull()
    state.slidesToShow = 1
    await settle()
    node.click()
    host.querySelector<HTMLElement>('b.slick-prev')!.click()
    expect(host.querySelectorAll('.slick-arrow')).toHaveLength(2)
  })

  it('tells the slot whether it is for a copy', async () => {
    const { host } = mountVapor(Slider, { items: ['a', 'b'] }, {
      default: (props: any) => text(`${props.item}${props.index}${props.cloned ? ' copy' : ''}`),
    })
    await settle()
    expect(Array.from(host.querySelectorAll('.slick-slide'), slide => slide.textContent)).toEqual(['b1 copy', 'a0', 'b1', 'a0 copy'])
  })

  it('tells that child elements need items', () => {
    resetWarned()
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { host } = mountVapor(Slider, {}, { default: () => text('a') })
    expect(error.mock.calls.flat().join()).toContain('Use `items`')
    expect(host.querySelector('.slick-slide')).toBeNull()

    error.mockClear()
    mountVapor(Slider, { items: [] }, { default: () => text('a') })
    expect(error).not.toHaveBeenCalled()
  })
})
