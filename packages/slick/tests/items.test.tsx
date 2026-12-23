import createNode from '@v-c/util/dist/createNode'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, shallowReactive, shallowRef } from 'vue'
import Slider from '../src'
import Counter from './Counter.vue'
import EmitArrow from './EmitArrow.vue'
import Items from './Items.vue'
import PropArrow from './PropArrow.vue'
import Wrap from './Wrap.vue'

/** As in a browser: the list is 300px wide, and a slide as wide as its style or content says. */
function widthOf(el: HTMLElement): number {
  if (el.classList.contains('slick-list'))
    return 300
  const card = el.querySelector<HTMLElement>('.card')
  return Number.parseFloat(el.style.width) || Number.parseFloat(card?.style.width || '0')
}

function leftOf(el: HTMLElement) {
  let left = 0
  for (let prev = el.previousElementSibling; prev; prev = prev.previousElementSibling)
    left += widthOf(prev as HTMLElement)
  return left
}

function mountItems(settings: Record<string, any> = {}, props: Record<string, any> = {}) {
  // Not with `setProps`: test utils keep a value that has a ref in it, like a node of Vapor
  const state = shallowReactive<Record<string, any>>({ settings, items: [1, 2, 3], ...props })
  const target = shallowRef()
  const wrapper = mount(() => <Items ref={target} {...state} />, { attachTo: document.body })
  const set = async (change: Record<string, any>) => {
    Object.assign(state, change)
    await nextTick()
  }
  const texts = () => wrapper.findAll('.slick-slide').map(slide => slide.text())
  const current = () => wrapper.find('.slick-current').attributes('data-index')
  return { wrapper, set, texts, current, slider: () => target.value.getSlider() }
}

/** Reports the size of an element to the observers of the slider, as a browser does. */
function mockResizeObserver() {
  const observers = new Map<object, { targets: Set<Element>, callback: () => void }>()
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) {
      observers.set(this, { targets: new Set(), callback })
    }

    observe(el: Element) {
      observers.get(this)!.targets.add(el)
    }

    disconnect() {
      observers.get(this)!.targets.clear()
    }
  })
  return (el: Element) => {
    const found = [...observers.values()].filter(({ targets }) => targets.has(el))
    found.forEach(({ callback }) => callback())
    return found.length
  }
}

async function settle(time = 1000) {
  await vi.advanceTimersByTimeAsync(time)
  await nextTick()
}

const isVapor = !!(Slider as any).__vapor

describe('slick with items', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return widthOf(this)
    })
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
      return leftOf(this)
    })
  })

  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('renders a slide for each item, with copies around them', async () => {
    const { wrapper, set, texts, current } = mountItems()
    await settle()
    expect(texts()).toEqual(['3', '1', '2', '3', '1'])
    expect(wrapper.findAll('.slick-slide').map(slide => slide.attributes('data-index'))).toEqual(['-1', '0', '1', '2', '3'])
    expect(wrapper.findAll('.slick-cloned')).toHaveLength(2)
    const card = wrapper.find<HTMLElement>('.slick-slide > div > .card')
    expect([card.attributes('tabindex'), card.element.style.width, card.element.style.display]).toEqual(['-1', '100%', 'inline-block'])

    await wrapper.find('.slick-next').trigger('click')
    await settle()
    expect(current()).toBe('1')

    await set({ items: ['a', 'b'] })
    await settle()
    expect(texts()).toEqual(['b', 'a', 'b', 'a'])
    await set({ items: ['a'] })
    await settle()
    expect(texts()).toEqual(['a'])
    expect(current()).toBe('0')
    await set({ items: [] })
    expect(texts()).toEqual([])
  })

  it('keeps the state of the slides and of their copies apart', async () => {
    const { wrapper, set, slider } = mountItems({}, { items: ['a', 'b', 'c'], stateful: true })
    const counters = () => wrapper.findAll('.counter').map(counter => counter.text())
    await settle()
    await wrapper.find('[data-index="0"] .counter').trigger('click')
    expect(counters()).toEqual(['c', 'a1', 'b', 'c', 'a'])
    slider().slickNext()
    await settle()
    expect(counters()).toEqual(['c', 'a1', 'b', 'c', 'a'])
    await set({ items: ['A', 'b', 'c'] })
    expect(counters()).toEqual(['c', 'A1', 'b', 'c', 'A'])
    await set({ settings: { dots: true, className: 'x' } })
    expect(counters()).toEqual(['c', 'A1', 'b', 'c', 'A'])
  })

  it('groups the items into rows', async () => {
    const { wrapper } = mountItems({ rows: 2, slidesPerRow: 2, infinite: false }, { items: [1, 2, 3, 4, 5, 6, 7] })
    await settle()
    const slides = wrapper.findAll('.slick-slide').map(slide =>
      Array.from(slide.element.children, row => Array.from(row.children, cell => cell.textContent!.trim())))
    expect(slides).toEqual([[['1', '2'], ['3', '4']], [['5', '6'], ['7']]])
    expect(wrapper.find<HTMLElement>('.card').element.style.width).toBe('50%')
  })

  it.each([[true, -180], [false, 0]])('starts at the first slide with variableWidth, infinite: %s', async (infinite, left) => {
    const { wrapper } = mountItems({ variableWidth: true, infinite }, { widths: ['100px', '50px', '30px'] })
    await settle()
    const track = wrapper.find<HTMLElement>('.slick-track').element
    expect(track.style.transform).toBe(`translate3d(${left}px, 0px, 0px)`)
    await wrapper.find('.slick-next').trigger('click')
    await settle()
    expect(track.style.transform).toBe(`translate3d(${left - 100}px, 0px, 0px)`)
  })

  it('renders lazy slides and their copies once they are reached', async () => {
    const { texts, slider } = mountItems({ lazyLoad: 'ondemand' })
    await settle()
    expect(texts()).toEqual(['', '1', '', '', '1'])
    for (const expected of [['', '1', '2', '', '1'], ['3', '1', '2', '3', '1']]) {
      slider().slickNext()
      await settle()
      expect(texts()).toEqual(expected)
    }
  })

  it('moves the slides with the mouse, and does not select the one where a drag ends', async () => {
    const { wrapper, current } = mountItems({ focusOnSelect: true, slidesToShow: 2 }, { items: [1, 2, 3, 4, 5] })
    await settle()
    const card = wrapper.find('[data-index="1"] h3')
    const track = wrapper.find<HTMLElement>('.slick-track').element
    const before = track.style.transform
    await card.trigger('mousedown', { clientX: 200, clientY: 0 })
    await card.trigger('mousemove', { clientX: 180, clientY: 0 })
    expect(track.style.transform).not.toBe(before)
    await card.trigger('mouseup', { clientX: 180, clientY: 0 })
    await card.trigger('click')
    await settle()
    // Too short for the next slide
    expect([track.style.transform, current()]).toEqual([before, '0'])

    await card.trigger('click')
    await settle()
    expect(current()).toBe('1')

    await card.trigger('mousedown', { clientX: 200, clientY: 0 })
    await card.trigger('mousemove', { clientX: 20, clientY: 0 })
    await card.trigger('mouseup', { clientX: 20, clientY: 0 })
    await settle()
    expect(current()).toBe('2')
    // Nothing is held any more
    const after = track.style.transform
    await card.trigger('mousemove', { clientX: 100, clientY: 0 })
    expect(track.style.transform).toBe(after)
  })

  it('can prevent the browser from scrolling while a finger moves the slides', async () => {
    const { wrapper, current } = mountItems()
    await settle()
    const list = wrapper.find('.slick-list').element
    const touch = async (type: string, pageX: number) => {
      const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches: [{ pageX, pageY: 0 }] })
      list.dispatchEvent(event)
      await nextTick()
      return event.defaultPrevented
    }
    expect(await touch('touchmove', 0)).toBe(false)
    await touch('touchstart', 200)
    expect(await touch('touchmove', 100)).toBe(true)
    await touch('touchend', 100)
    await settle()
    expect(current()).toBe('1')
  })

  it('does nothing with a mouse, finger or key while there are too few slides', async () => {
    const beforeChange = vi.fn()
    const { wrapper } = mountItems({ slidesToShow: 3, dots: true, beforeChange })
    await settle()
    const list = wrapper.find('.slick-list')
    await list.trigger('mousedown', { clientX: 200 })
    await list.trigger('mousemove', { clientX: 0 })
    await list.trigger('mouseup', { clientX: 0 })
    await list.trigger('keydown', { keyCode: 39 })
    await settle()
    expect(beforeChange).not.toHaveBeenCalled()
    expect(wrapper.find('.slick-arrow, .slick-dots').exists()).toBe(false)
  })

  it.each([
    ['a node', () => createNode(Counter, () => ({ label: 'go' }))],
    ['a function', () => () => createNode(Counter, () => ({ label: 'go' }))],
  ])('adds what an arrow needs to %s', async (_, create) => {
    const { wrapper, set, current } = mountItems({ nextArrow: create(), prevArrow: create(), infinite: false })
    await settle()
    const arrows = () => wrapper.findAll('.slick-arrow')
    expect(arrows().map(arrow => arrow.attributes('class'))).toEqual([
      'counter slick-arrow slick-prev slick-disabled',
      'counter slick-arrow slick-next',
    ])
    await arrows()[0]!.trigger('click')
    await settle()
    expect(current()).toBe('0')
    const next = arrows()[1]!.element
    await arrows()[1]!.trigger('click')
    await settle()
    expect(current()).toBe('1')
    expect(arrows().map(arrow => arrow.attributes('currentslide'))).toEqual(['1', '1'])
    expect(arrows()[0]!.classes()).not.toContain('slick-disabled')
    // Still the same one, with its own state
    expect(arrows()[1]!.element).toBe(next)
    expect(next.textContent!.trim()).toBe('go1')

    await set({ settings: { infinite: false, nextArrow: 'text' } })
    expect(arrows().map(arrow => arrow.text())).toEqual(['Previous', 'Next'])
  })

  it('renders custom dots', async () => {
    const { wrapper, set, current } = mountItems({
      dots: true,
      customPaging: (index: number) => index === 1 ? 'text' : createNode(Counter, () => ({ label: `p${index}` })),
      appendDots: (dots: any[]) => createNode(Wrap, () => ({ title: `${dots.length}` }), { default: () => dots }),
    })
    await settle()
    const dots = () => wrapper.find('section')
    expect(dots().classes()).toEqual(['wrap', 'slick-dots'])
    expect(dots().attributes('title')).toBe('3')
    expect(wrapper.findAll('.slick-dots')).toHaveLength(1)
    // Only nodes can be used
    expect(dots().findAll('li').map(dot => dot.text())).toEqual(['p0', '2', 'p2'])
    for (const index of [2, 1]) {
      const button = dots().findAll('li button')[index]!
      await button.trigger('click')
      await settle()
      expect(current()).toBe(`${index}`)
      expect(dots().findAll('li').map(dot => dot.classes().includes('slick-active'))).toEqual([0, 1, 2].map(i => i === index))
      // It has not been created again
      expect(dots().findAll('li button')[index]!.element).toBe(button.element)
    }
    await set({ items: [1, 2, 3, 4] })
    await settle()
    expect(dots().attributes('title')).toBe('4')
    expect(dots().findAll('li')).toHaveLength(4)

    await set({ settings: { dots: true, customPaging: (index: number) => createNode(Counter, () => ({ label: `q${index}` })) } })
    expect(wrapper.findAll('ul.slick-dots > li').map(dot => dot.text())).toEqual(['q0', 'q1', 'q2', 'q3'])
    await wrapper.findAll('ul.slick-dots button')[3]!.trigger('click')
    await settle()
    expect(current()).toBe('3')
    await set({ settings: { dots: true } })
    expect(wrapper.findAll('ul.slick-dots button').map(dot => dot.text())).toEqual(['1', '2', '3', '4'])
  })

  it('hides custom dots, and shows them again', async () => {
    const isShown = shallowRef(false)
    const { wrapper, set } = mountItems({
      dots: true,
      // The Virtual DOM compiles this to a block, which collects the dots
      customPaging: (index: number) => isVapor ? createNode(Counter, () => ({ label: `p${index}` })) : <Counter label={`p${index}`} />,
      appendDots: (dots: any[]) => isShown.value ? createNode(Wrap, undefined, { default: () => dots }) : null,
    })
    await settle()
    expect(wrapper.find('.slick-dots').exists()).toBe(false)
    isShown.value = true
    await settle()
    expect(wrapper.findAll('section.slick-dots li').map(dot => dot.text())).toEqual(['p0', 'p1', 'p2'])
    isShown.value = false
    await settle()
    expect(wrapper.find('.slick-dots').exists()).toBe(false)
    await set({ settings: {} })
    expect(wrapper.findAll('.slick-slide')).toHaveLength(5)
  })

  it('takes a vnode from appendDots that leaves the dots out', async () => {
    const onError = vi.fn()
    process.on('unhandledRejection', onError)
    const { wrapper, set } = mountItems({ dots: true, appendDots: (dots: any[]) => <ul class="mine">{dots.length}</ul> })
    await settle()
    expect(wrapper.find('ul.mine.slick-dots').text()).toBe('3')
    await set({ items: [1, 2] })
    await settle()
    expect(wrapper.find('ul.mine.slick-dots').text()).toBe('2')
    process.off('unhandledRejection', onError)
    expect(onError).not.toHaveBeenCalled()
  })

  it('gives a custom arrow its props before it is set up', async () => {
    const onSetup = vi.fn()
    mountItems({ nextArrow: () => createNode(PropArrow, () => ({ onSetup })) })
    await settle()
    expect(onSetup.mock.calls).toEqual([[0, 3]])
  })

  it('moves one slide with an arrow that emits what the node in it tells', async () => {
    const nextArrow = () => createNode(EmitArrow, () => ({
      render: (press: () => void) => createNode(Counter, () => ({ label: 'go', onClick: press })),
    }))
    const { wrapper, current } = mountItems({ nextArrow, waitForAnimate: false }, { items: [1, 2, 3, 4, 5] })
    await settle()
    await wrapper.find('.counter').trigger('click')
    await settle()
    expect(current()).toBe('1')
  })

  it('shows an arrow from a function again after a while without arrows', async () => {
    const settings = { infinite: false, nextArrow: () => createNode(Counter, () => ({ label: 'go' })) }
    const { wrapper, set, current } = mountItems(settings)
    await settle()
    await set({ settings: { ...settings, slidesToShow: 3 } })
    await settle()
    expect(wrapper.find('.slick-arrow').exists()).toBe(false)
    await set({ settings })
    await settle()
    for (const index of ['1', '2']) {
      await wrapper.find('.slick-next').trigger('click')
      await settle()
      expect([current(), wrapper.find('.slick-next').text()]).toEqual([index, `go${index}`])
    }
    expect(wrapper.find('.slick-next').classes()).toContain('slick-disabled')
  })

  it('has no slides until the items are there', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    for (const empty of [undefined, null]) {
      const { wrapper, set, texts } = mountItems({}, { items: empty })
      await settle()
      expect(wrapper.find('.slick-slide').exists()).toBe(false)
      await set({ items: ['a', 'b'] })
      await settle()
      expect(texts()).toEqual(['b', 'a', 'b', 'a'])
    }
    expect(error).not.toHaveBeenCalled()
  })

  it('has the height of the current slide when it is there and when its props change', async () => {
    const heights: Record<string, number> = { a: 10, b: 20, c: 30 }
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return heights[this.textContent!.trim()] ?? 5
    })
    const report = mockResizeObserver()
    const settings = { adaptiveHeight: true }
    const { wrapper, set } = mountItems(settings, { items: ['a', 'b', 'c'] })
    await settle()
    const list = wrapper.find<HTMLElement>('.slick-list').element
    expect(list.style.height).toBe('10px')
    // Not on its own, as before
    await wrapper.find('.slick-next').trigger('click')
    await settle()
    expect(list.style.height).toBe('10px')
    await set({ settings: { ...settings, dots: true } })
    expect(list.style.height).toBe('20px')

    await set({ settings: {} })
    expect(list.style.height).toBe('')
    wrapper.unmount()
    expect(report(list)).toBe(0)
  })

  it('has the height of all the slides it shows with vertical', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40)
    const { wrapper } = mountItems({ adaptiveHeight: true, vertical: true, slidesToShow: 3 }, { items: [1, 2, 3, 4, 5] })
    const height = () => wrapper.find<HTMLElement>('.slick-list').element.style.height
    await settle()
    expect(height()).toBe('120px')
    await wrapper.find('.slick-next').trigger('click')
    await settle()
    expect(height()).toBe('120px')
  })

  it('has no height of a single slide once it is vertical with too few of them', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40)
    const settings = { adaptiveHeight: true, slidesToShow: 2 }
    const { wrapper, set } = mountItems(settings, { items: [1, 2, 3] })
    const height = () => wrapper.find<HTMLElement>('.slick-list').element.style.height
    await settle()
    expect(height()).toBe('40px')
    await set({ settings: { ...settings, vertical: true }, items: [1, 2] })
    await settle()
    expect(height()).toBe('')
  })

  it.each([0, null])('takes %s for one slide per row', async (slidesPerRow) => {
    const { wrapper } = mountItems({ slidesPerRow })
    await settle()
    expect(wrapper.find<HTMLElement>('.card').element.style.width).toBe('100%')
  })

  it('reverses the slides with rtl', async () => {
    const { texts, wrapper, current } = mountItems({ rtl: true })
    await settle()
    expect(texts()).toEqual(['1', '3', '2', '1', '3'])
    expect(wrapper.findAll('.slick-slide').map(slide => slide.attributes('data-index'))).toEqual(['3', '2', '1', '0', '-1'])
    // The keys are reversed as well
    await wrapper.find('.slick-list').trigger('keydown', { keyCode: 37 })
    await settle()
    expect(current()).toBe('1')
  })

  it('has no copies with fade, but puts the slides on top of each other', async () => {
    const { texts, wrapper } = mountItems({ fade: true })
    await settle()
    expect(texts()).toEqual(['1', '2', '3'])
    const styles = () => wrapper.findAll<HTMLElement>('.slick-slide').map(({ element: { style } }) => `${style.left} ${style.opacity}`)
    expect(styles()).toEqual(['0px 1', '-300px 0', '-600px 0'])
    await wrapper.find('.slick-next').trigger('click')
    await settle()
    expect(styles()).toEqual(['0px 0', '-300px 1', '-600px 0'])
  })

  it('hides what is not in view from screen readers, starts at initialSlide and tells about changes', async () => {
    const beforeChange = vi.fn()
    const { wrapper, current } = mountItems({ initialSlide: 1, className: 'mine', style: { color: 'red' }, beforeChange })
    await settle()
    const root = wrapper.find<HTMLElement>('.slick-slider').element
    expect([root.className, root.style.color]).toEqual(['slick-slider mine slick-initialized', 'red'])
    const visible = () => wrapper.findAll('[aria-hidden="false"]').map(slide => slide.attributes('data-index'))
    expect([current(), visible()]).toEqual(['1', ['1']])

    await wrapper.find('.slick-list').trigger('keydown', { keyCode: 39 })
    await settle()
    expect([current(), visible()]).toEqual(['2', ['2']])
    await wrapper.find('.slick-list').trigger('keydown', { keyCode: 37 })
    await settle()
    expect(current()).toBe('1')
    expect(beforeChange.mock.calls).toEqual([[1, 2], [2, 1]])
  })

  it('shows a lazy copy that comes into view with its content', async () => {
    const { texts, wrapper } = mountItems({ lazyLoad: 'ondemand', slidesToShow: 2, centerMode: true }, { items: [1, 2, 3, 4, 5] })
    await settle()
    const shown = wrapper.findAll('.slick-active').map(slide => slide.text())
    expect(shown.length).toBeGreaterThan(0)
    expect(shown).not.toContain('')
    expect(texts()).toContain('')
  })

  it('ends a drag when the mouse leaves', async () => {
    const { wrapper, current } = mountItems()
    await settle()
    const list = wrapper.find('.slick-list')
    await list.trigger('mousedown', { clientX: 250 })
    await list.trigger('mousemove', { clientX: 50 })
    await list.trigger('mouseleave', { clientX: 50 })
    await settle()
    expect(current()).toBe('1')
  })

  it('has no height of a former slide once there are too few', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40)
    const { wrapper, set, slider } = mountItems({ adaptiveHeight: true, slidesToShow: 2 }, { items: [1, 2, 3, 4, 5] })
    const height = () => wrapper.find<HTMLElement>('.slick-list').element.style.height
    slider().slickGoTo(3)
    await settle()
    expect(height()).toBe('40px')
    await set({ items: [1, 2] })
    expect(height()).toBe('')
  })

  it('follows the breakpoints', async () => {
    const listeners: Record<string, (event: any) => void> = {}
    const removed: string[] = []
    vi.stubGlobal('matchMedia', (query: string) => ({
      addEventListener: (_: string, listener: any) => listeners[query] = listener,
      removeEventListener: () => removed.push(query),
    }))
    const { wrapper, texts } = mountItems({
      className: 'x',
      responsive: [{ breakpoint: 600, settings: { slidesToShow: 2 } }, { breakpoint: 400, settings: 'unslick' }],
    })
    await settle()
    const [small, middle, large] = ['(min-width: 0px) and (max-width: 400px)', '(min-width: 401px) and (max-width: 600px)', '(min-width: 600px)']
    expect(Object.keys(listeners)).toEqual([small, middle, large])
    const match = async (query: string) => {
      listeners[query]!({ matches: true })
      await settle()
    }
    await match(middle!)
    expect(wrapper.findAll('.slick-active')).toHaveLength(2)
    await match(small!)
    expect(wrapper.find('.slick-slider').exists()).toBe(false)
    expect(wrapper.findAll('.regular.slider.x > .card').map(card => card.text())).toEqual(['1', '2', '3'])
    await match(large!)
    expect(texts()).toEqual(['3', '1', '2', '3', '1'])
    wrapper.unmount()
    expect(removed).toEqual([small, middle, large])
  })

  it('moves the slider that it has as asNavFor', async () => {
    const other = mountItems()
    const first = mountItems({ asNavFor: other.slider() })
    await settle()
    first.slider().slickGoTo(2)
    await settle()
    expect([first.current(), other.current()]).toEqual(['2', '2'])
  })

  it('plays until it is paused, hovered or unmounted', async () => {
    const afterChange = vi.fn()
    const { wrapper, slider } = mountItems({ autoplay: true, autoplaySpeed: 950, speed: 100, afterChange })
    await settle(50)
    await settle(1100)
    expect(afterChange.mock.calls).toEqual([[1]])
    await wrapper.find('.slick-track').trigger('mouseenter')
    await settle(3000)
    expect(afterChange).toHaveBeenCalledTimes(1)
    await wrapper.find('.slick-track').trigger('mouseleave')
    await settle(1100)
    expect(afterChange).toHaveBeenCalledTimes(2)
    slider().slickPause()
    await settle(3000)
    expect(afterChange).toHaveBeenCalledTimes(2)
    slider().slickPlay()
    await settle(1100)
    expect(afterChange).toHaveBeenCalledTimes(3)
    wrapper.unmount()
    await settle(3000)
    expect(afterChange).toHaveBeenCalledTimes(3)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('initializes again after a change of the items or settings, not of the slide', async () => {
    const onReInit = vi.fn()
    const settings = { onReInit }
    const { set, slider } = mountItems(settings)
    await settle()
    slider().slickNext()
    await settle()
    expect(onReInit).not.toHaveBeenCalled()
    await set({ items: ['a', 'b', 'c'] })
    expect(onReInit).toHaveBeenCalledTimes(1)
    await set({ settings: { onReInit, dots: true } })
    expect(onReInit).toHaveBeenCalledTimes(2)
  })
})
