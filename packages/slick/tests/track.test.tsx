import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { compile, createSSRApp, defineComponent, h, nextTick, reactive, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Slider from '../src'
import Track from '../src/Track.vue'

// Vapor needs `items`, see `items.test.tsx`
const isVapor = !!(Slider as any).__vapor

const Box = defineComponent({
  props: { text: String },
  setup: (props, { slots }) => () => (
    <section>
      {props.text}
      {slots.default?.()}
    </section>
  ),
})

function mountTemplate(template: string, state: Record<string, any>) {
  return mount(defineComponent({
    components: { Slider, Box },
    setup: () => state,
    render: compile(`<Slider infinite>${template}</Slider>`) as any,
  }))
}

describe.skipIf(isVapor)('slick track', () => {
  // The last slide is cloned before the first one, and the first slide after the last one
  const texts = (text: string) => [3, 1, 2, 3, 1].map(i => `${text}${i}`)

  it.each([
    ['elements', '<div v-for="i in 3" :key="i"><h3>{{ text }}{{ i }}</h3></div>'],
    ['text', '<div v-for="i in 3" :key="i">{{ text }}{{ i }}</div>'],
    ['nested lists', '<div v-for="i in 3" :key="i"><p v-for="j in 1" :key="j"><b v-if="text">{{ text }}</b>{{ i }}</p></div>'],
    ['a component', '<Box v-for="i in 3" :key="i" :text="text + i" />'],
    ['a component with a slot', '<Box v-for="i in 3" :key="i"><h3>{{ text }}{{ i }}</h3></Box>'],
    ['a nested component with a slot', '<div v-for="i in 3" :key="i"><Box><h3>{{ text }}{{ i }}</h3></Box></div>'],
  ])('updates slides made of %s, including their clones', async (_, template) => {
    const state = reactive({ text: 'a' })
    const wrapper = mountTemplate(template, state)
    const getTexts = () => wrapper.findAll('.slick-slide').map(slide => slide.text())
    await nextTick()
    expect(getTexts()).toEqual(texts('a'))

    const slides = wrapper.findAll('.slick-slide').map(slide => slide.element)
    for (const text of ['b', 'c']) {
      state.text = text
      await nextTick()
      expect(getTexts()).toEqual(texts(text))
    }
    expect(wrapper.findAll('.slick-slide').map(slide => slide.element)).toEqual(slides)
    wrapper.unmount()
  })

  it('updates component slides with children passed as an array', async () => {
    const text = ref('a')
    const wrapper = mount(() => (
      <Slider infinite>
        {[1, 2, 3].map(i => h(Box as any, { key: i }, [h('h3', [h('b', `${text.value}${i}`)])]))}
      </Slider>
    ))
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    for (const value of ['b', 'c']) {
      text.value = value
      await nextTick()
      expect(wrapper.findAll('.slick-slide').map(slide => slide.text())).toEqual(texts(value))
    }
    vi.restoreAllMocks()
  })

  it('points template refs to the slides and not to their clones', async () => {
    const firstRef = ref<HTMLElement>()
    const lastRef = ref<HTMLElement>()
    const onClick = vi.fn()
    const text = ref('a')
    const wrapper = mount(() => (
      <Slider infinite>
        <div><h3 ref={firstRef} onClick={() => onClick(text.value)}>{text.value}</h3></div>
        <div>{text.value}</div>
        <div ref={lastRef}>{text.value}</div>
      </Slider>
    ))
    const indexOf = (el?: HTMLElement) => el?.closest('.slick-slide')?.getAttribute('data-index')
    expect([indexOf(firstRef.value), indexOf(lastRef.value)]).toEqual(['0', '2'])

    text.value = 'b'
    await nextTick()
    expect([indexOf(firstRef.value), indexOf(lastRef.value)]).toEqual(['0', '2'])

    // The slide and its clone both keep their event handlers
    const titles = wrapper.findAll('h3')
    expect(titles).toHaveLength(2)
    for (const title of titles) {
      await title.trigger('click')
    }
    expect(onClick.mock.calls).toEqual([['b'], ['b']])
  })

  it.each([
    ['the clones were removed', { slidesPerRow: 1 }, { infinite: false }],
    ['the elements moved to other slides', { slidesPerRow: 2 }, { list: [2, 3, 4] }],
  ])('has all elements in a function ref again on the next slide after %s', async (_, settings, change) => {
    vi.useFakeTimers()
    const state = reactive({ list: [1, 2, 3, 4], infinite: true })
    const slider = ref()
    const elements: Record<number, any> = {}
    const wrapper = mount(() => (
      <Slider ref={slider} infinite={state.infinite} {...settings}>
        {state.list.map(i => <div key={i}><b ref={(el: any) => { elements[i] = el }}>{i}</b></div>)}
      </Slider>
    ), { attachTo: document.body })
    await vi.advanceTimersByTimeAsync(100)

    Object.assign(state, change)
    await nextTick()
    slider.value.slickNext()
    await vi.advanceTimersByTimeAsync(1000)
    expect(state.list.map(i => elements[i]?.isConnected && elements[i].textContent)).toEqual(state.list.map(String))
    wrapper.unmount()
    vi.useRealTimers()
  })

  it('fills the clones that are added after hydration', async () => {
    const infinite = ref(false)
    const slides = [1, 2, 3].map(i => h('div', { key: i }, [h(Box as any, { text: `a${i}` })]))
    const render = () => (
      <Track
        {...{
          infinite: infinite.value,
          fade: false,
          slideCount: 3,
          slidesToShow: 1,
          slidesToScroll: 1,
          currentSlide: 0,
          targetSlide: 0,
          slideWidth: 10,
          lazyLoadedList: [],
          children: slides,
        } as any}
      />
    )
    const container = document.createElement('div')
    container.innerHTML = await renderToString(createSSRApp(render))
    const app = createSSRApp(render)
    app.mount(container)
    const getTexts = () => Array.from(container.querySelectorAll('.slick-slide'), slide => slide.textContent)
    expect(getTexts()).toEqual(['a1', 'a2', 'a3'])

    for (const _ of [1, 2]) {
      infinite.value = true
      await nextTick()
      expect(getTexts()).toEqual(texts('a'))
      infinite.value = false
      await nextTick()
      expect(getTexts()).toEqual(['a1', 'a2', 'a3'])
    }
    app.unmount()
  })
})
