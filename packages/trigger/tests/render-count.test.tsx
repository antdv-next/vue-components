import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import Trigger from '../src'

const isVapor = !!(Trigger as any).__vapor

const Target = defineComponent({
  setup(_, { expose }) {
    const root = shallowRef<HTMLElement>()
    expose({ nativeElement: root })
    return () => h('button', { ref: root })
  },
})

describe('trigger render count', () => {
  // The slots of a wrapper without a parent component render twice in any Vapor
  // component, so the test below has a parent
  it.runIf(!isVapor).each([['an element', 'button'], ['a component', Target]])('renders once on mount around %s', async (_, target) => {
    const child = vi.fn(() => h(target as any))
    const wrapper = mount(Trigger as any, { props: { popup: 'popup', action: ['click'] }, slots: { default: child } })
    await nextTick()
    await nextTick()
    expect(child).toHaveBeenCalledTimes(1)

    await wrapper.find('button').trigger('click')
    await nextTick()
    expect(document.body.textContent).toContain('popup')
    wrapper.unmount()
  })

  it.each([['an element', 'button'], ['a component', Target]])('renders %s once in a parent', async (_, target) => {
    const child = vi.fn(() => h(target as any))
    const wrapper = mount(() => <Trigger popup="popup" action={['click']}>{{ default: child }}</Trigger>)
    await nextTick()
    await nextTick()
    expect(child).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
})

describe('open popup render count', () => {
  const flush = () => new Promise(resolve => setTimeout(resolve, 50))
  let wrapper: ReturnType<typeof mount> | undefined

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    document.body.innerHTML = ''
  })

  it('does not render again when a scroll leaves the alignment unchanged', async () => {
    const popup = vi.fn(() => h('span', 'popup'))
    wrapper = mount(Trigger as any, {
      attachTo: document.body,
      props: {
        popupVisible: true,
        popup,
        popupPlacement: 'top',
        builtinPlacements: { top: { points: ['bc', 'tc'], offset: [0, -4], overflow: { adjustY: true } } },
      },
      slots: { default: () => h('button') },
    })
    await flush()
    // The end of the enter transition aligns too
    await flush()
    popup.mockClear()
    // Every align suppresses the transitions of the popup once
    const popupStyle = document.querySelector<HTMLElement>('.vc-trigger-popup')!.style
    const setProperty = vi.spyOn(popupStyle, 'setProperty')

    for (let i = 0; i < 5; i += 1) {
      window.dispatchEvent(new Event('scroll'))
      await flush()
    }
    expect(setProperty.mock.calls.filter(([, value]) => value === 'none')).toHaveLength(5)
    expect(popup).not.toHaveBeenCalled()
    // Transitions suppressed for measuring come back without a render
    expect(popupStyle.transitionProperty).toBe('')

    const target = wrapper.find('button').element
    target.getBoundingClientRect = () => new DOMRect(30, 40, 10, 10)
    window.dispatchEvent(new Event('scroll'))
    await flush()
    // Vapor moves the popup without rendering its content
    expect(popup.mock.calls.length > 0).toBe(!isVapor)
    expect(document.querySelector<HTMLElement>('.vc-trigger-popup')!.style.left).toBe('35px')
  })

  it('keeps its own offsets over styles written in onPopupAlign', async () => {
    wrapper = mount(Trigger as any, {
      attachTo: document.body,
      props: {
        popupVisible: true,
        popup: 'popup',
        popupPlacement: 'bottom',
        builtinPlacements: { bottom: { points: ['tl', 'bl'] } },
        onPopupAlign: (element: HTMLElement) => {
          element.style.left = '77px'
        },
      },
      slots: { default: () => h('button') },
    })
    await flush()
    const popupElement = document.querySelector<HTMLElement>('.vc-trigger-popup')!
    expect(popupElement.style.left).toBe('0px')

    window.dispatchEvent(new Event('scroll'))
    await flush()
    expect(popupElement.style.left).toBe('0px')
  })

  it('refreshes the popup on forceAlign even when the alignment is unchanged', async () => {
    let content = 'before'
    wrapper = mount(Trigger as any, {
      attachTo: document.body,
      props: { popupVisible: true, popup: () => content },
      slots: { default: () => h('button') },
    })
    await flush()
    const popupElement = document.querySelector<HTMLElement>('.vc-trigger-popup')!
    expect(popupElement.textContent).toBe('before')

    content = 'after'
    ;(wrapper.vm as any).forceAlign()
    // A scroll in the same tick is merged into the forced align
    window.dispatchEvent(new Event('scroll'))
    await flush()
    expect(popupElement.textContent).toBe('after')
  })

  it('asks for the class name from the align info again when reopened', async () => {
    let theme = 'light'
    wrapper = mount(Trigger as any, {
      attachTo: document.body,
      props: { popupVisible: true, popup: 'popup', getPopupClassNameFromAlign: () => theme },
      slots: { default: () => h('button') },
    })
    await flush()
    const popupElement = document.querySelector<HTMLElement>('.vc-trigger-popup')!
    expect(popupElement.classList).toContain('light')

    await wrapper.setProps({ popupVisible: false })
    await flush()
    theme = 'dark'
    await wrapper.setProps({ popupVisible: true })
    await flush()
    expect(popupElement.classList).toContain('dark')
  })

  it('follows a placement that is changed in place', async () => {
    const placement = { points: ['tl', 'bl'] }
    wrapper = mount(Trigger as any, {
      attachTo: document.body,
      props: {
        popupVisible: true,
        popup: 'popup',
        arrow: true,
        popupPlacement: 'custom',
        builtinPlacements: { custom: placement },
      },
      slots: { default: () => h('button') },
    })
    await flush()
    const arrow = document.querySelector<HTMLElement>('.vc-trigger-popup-arrow')!
    expect(arrow.style.top).toBe('0px')

    placement.points = ['bl', 'tl']
    window.dispatchEvent(new Event('scroll'))
    await flush()
    expect(arrow.style.top).toBe('')
    expect(arrow.style.bottom).toBe('0px')
  })

  it('aligns once per scroll frame while the target is being sampled', async () => {
    const onPopupAlign = vi.fn()
    wrapper = mount(Trigger as any, {
      attachTo: document.body,
      props: { popupVisible: true, popup: 'popup', onPopupAlign },
      slots: { default: () => h('button') },
    })
    await flush()

    const target = wrapper.find('button').element
    let top = 0
    target.getBoundingClientRect = () => new DOMRect(0, top, 10, 10)
    document.dispatchEvent(new Event('transitionrun', { bubbles: true }))
    await flush()
    onPopupAlign.mockClear()

    const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
    for (let i = 0; i < 10; i += 1) {
      top += 5
      window.dispatchEvent(new Event('scroll'))
      await frame()
    }
    await frame()
    expect(onPopupAlign).toHaveBeenCalledTimes(10)

    // Moves without a scroll are still followed
    top += 5
    await flush()
    expect(onPopupAlign).toHaveBeenCalledTimes(11)
  })
})
